//! All SQL lives here. Functions take a plain `&Connection` so they are easy to test.
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::{params, Connection, OptionalExtension, Row};

use crate::{
    error::{AppError, Result},
    models::{Account, Message, MessageQuery, NewAccount, ProviderKind, StorageInfo},
    secrets::new_id,
};

fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

fn account_from(r: &Row) -> rusqlite::Result<Account> {
    let provider: String = r.get("provider")?;
    Ok(Account {
        id: r.get("id")?,
        name: r.get("name")?,
        address: r.get("address")?,
        provider: ProviderKind::parse(&provider).map_err(|e| rusqlite::Error::ToSqlConversionFailure(Box::new(e)))?,
        color_index: r.get("color_index")?,
        sync_enabled: r.get("sync_enabled")?,
        notify: r.get("notify")?,
        notify_preview: r.get("notify_preview")?,
        needs_reauth: r.get("needs_reauth")?,
    })
}

pub fn create_account(c: &Connection, new: &NewAccount) -> Result<Account> {
    let (name, address) = (new.name.trim(), new.address.trim());
    if name.is_empty() || !address.contains('@') {
        return Err(AppError::Invalid("an account needs a name and an email address".into()));
    }
    let id = new_id("acc");
    // Account dots cycle through four colour tokens.
    let color: i64 = c.query_row("SELECT count(*) FROM accounts", [], |r| r.get(0))?;
    c.execute(
        "INSERT INTO accounts (id, name, address, provider, color_index, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![id, name, address, new.provider.as_str(), color % 4 + 1, now_ms()],
    )
    .map_err(|e| match e {
        rusqlite::Error::SqliteFailure(f, _) if f.code == rusqlite::ErrorCode::ConstraintViolation => {
            AppError::Invalid("that account is already connected".into())
        }
        other => other.into(),
    })?;
    get_account(c, &id)
}

pub fn get_account(c: &Connection, id: &str) -> Result<Account> {
    c.query_row("SELECT * FROM accounts WHERE id = ?1", [id], account_from).optional()?.ok_or(AppError::NotFound)
}

pub fn list_accounts(c: &Connection) -> Result<Vec<Account>> {
    let mut s = c.prepare("SELECT * FROM accounts ORDER BY created_at, id")?;
    let rows = s.query_map([], account_from)?.collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(rows)
}

/// Removes the account and, through ON DELETE CASCADE, everything cached for it.
pub fn remove_account(c: &Connection, id: &str) -> Result<()> {
    if c.execute("DELETE FROM accounts WHERE id = ?1", [id])? == 0 {
        return Err(AppError::NotFound);
    }
    Ok(())
}

/// Idempotent: the same (account, provider message id) always maps to one row, so re-syncing cannot duplicate.
pub fn upsert_message(c: &Connection, m: &Message) -> Result<()> {
    c.execute(
        "INSERT INTO messages (id, account_id, provider_id, thread_id, folder_kind, from_name, from_address, to_addrs, cc_addrs, subject, snippet, date_ms, is_read, is_starred, has_attachments)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)
         ON CONFLICT (account_id, provider_id) DO UPDATE SET
           thread_id=excluded.thread_id, folder_kind=excluded.folder_kind, from_name=excluded.from_name, from_address=excluded.from_address,
           to_addrs=excluded.to_addrs, cc_addrs=excluded.cc_addrs, subject=excluded.subject, snippet=excluded.snippet, date_ms=excluded.date_ms,
           is_read=excluded.is_read, is_starred=excluded.is_starred, has_attachments=excluded.has_attachments",
        params![
            m.id, m.account_id, m.provider_id, m.thread_id, m.folder_kind, m.from_name, m.from_address,
            serde_json::to_string(&m.to).unwrap_or_else(|_| "[]".into()), serde_json::to_string(&m.cc).unwrap_or_else(|_| "[]".into()),
            m.subject, m.snippet, m.date_ms, m.is_read, m.is_starred, m.has_attachments
        ],
    )?;
    Ok(())
}

fn message_from(r: &Row) -> rusqlite::Result<Message> {
    let list = |col: &str| -> rusqlite::Result<Vec<String>> {
        let s: String = r.get(col)?;
        Ok(serde_json::from_str(&s).unwrap_or_default())
    };
    Ok(Message {
        id: r.get("id")?, account_id: r.get("account_id")?, provider_id: r.get("provider_id")?, thread_id: r.get("thread_id")?,
        folder_kind: r.get("folder_kind")?, from_name: r.get("from_name")?, from_address: r.get("from_address")?,
        to: list("to_addrs")?, cc: list("cc_addrs")?, subject: r.get("subject")?, snippet: r.get("snippet")?, date_ms: r.get("date_ms")?,
        is_read: r.get("is_read")?, is_starred: r.get("is_starred")?, has_attachments: r.get("has_attachments")?,
    })
}

/// One page, newest first, optionally scoped to one account (None = unified). Keyset pagination: no OFFSET scans.
pub fn list_messages(c: &Connection, q: &MessageQuery) -> Result<Vec<Message>> {
    let limit = q.limit.unwrap_or(50).min(200);
    let (after_date, after_id) = q.after.clone().unwrap_or((i64::MAX, String::new()));
    let mut s = c.prepare(
        "SELECT * FROM messages
         WHERE folder_kind = ?1 AND (?2 IS NULL OR account_id = ?2)
           AND (date_ms < ?3 OR (date_ms = ?3 AND id < ?4))
         ORDER BY date_ms DESC, id DESC LIMIT ?5",
    )?;
    let rows = s
        .query_map(params![q.folder_kind, q.account_id, after_date, if q.after.is_some() { after_id } else { "\u{10FFFF}".into() }, limit], message_from)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(rows)
}

pub fn get_setting(c: &Connection, key: &str) -> Result<Option<String>> {
    Ok(c.query_row("SELECT value FROM settings WHERE key = ?1", [key], |r| r.get(0)).optional()?)
}

pub fn set_setting(c: &Connection, key: &str, value: &str) -> Result<()> {
    c.execute("INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = excluded.value", params![key, value])?;
    Ok(())
}

/// Queue an action before touching the provider so it survives a crash or restart (applied in the sync milestone).
pub fn enqueue_action(c: &Connection, account_id: &str, message_id: Option<&str>, kind: &str, payload: &str) -> Result<i64> {
    c.execute(
        "INSERT INTO pending_actions (account_id, message_id, kind, payload, created_at) VALUES (?1,?2,?3,?4,?5)",
        params![account_id, message_id, kind, payload, now_ms()],
    )?;
    Ok(c.last_insert_rowid())
}

pub fn count_pending(c: &Connection) -> Result<i64> {
    Ok(c.query_row("SELECT count(*) FROM pending_actions WHERE status != 'failed'", [], |r| r.get(0))?)
}

pub fn storage_info(c: &Connection, db_path: &str) -> Result<StorageInfo> {
    Ok(StorageInfo {
        db_path: db_path.into(),
        schema_version: crate::db::migrations().current_version(c).map(|v| match v {
            rusqlite_migration::SchemaVersion::Inside(n) => n.get(),
            _ => 0,
        })?,
        encrypted: true,
        accounts: c.query_row("SELECT count(*) FROM accounts", [], |r| r.get(0))?,
        messages: c.query_row("SELECT count(*) FROM messages", [], |r| r.get(0))?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{db, models::Message};

    fn acct(c: &Connection, p: ProviderKind, addr: &str) -> Account {
        create_account(c, &NewAccount { name: "T".into(), address: addr.into(), provider: p }).unwrap()
    }

    fn msg(account: &str, provider_id: &str, date: i64, folder: &str) -> Message {
        Message {
            id: format!("{account}-{provider_id}"), account_id: account.into(), provider_id: provider_id.into(), thread_id: None, folder_kind: folder.into(),
            from_name: "A".into(), from_address: "a@example.com".into(), to: vec!["b@example.com".into()], cc: vec![], subject: "s".into(), snippet: "p".into(),
            date_ms: date, is_read: false, is_starred: false, has_attachments: false,
        }
    }

    #[test]
    fn accounts_round_trip_and_reject_duplicates() {
        let c = db::open_memory();
        let a = acct(&c, ProviderKind::Gmail, "x@example.com");
        assert_eq!(list_accounts(&c).unwrap(), vec![a]);
        assert!(create_account(&c, &NewAccount { name: "T".into(), address: "x@example.com".into(), provider: ProviderKind::Gmail }).is_err());
        // Same address on another provider is a different account.
        acct(&c, ProviderKind::Outlook, "x@example.com");
        assert!(create_account(&c, &NewAccount { name: "".into(), address: "bad".into(), provider: ProviderKind::Gmail }).is_err());
    }

    #[test]
    fn upsert_is_idempotent_and_updates_in_place() {
        let c = db::open_memory();
        let a = acct(&c, ProviderKind::Gmail, "x@example.com");
        let mut m = msg(&a.id, "p1", 100, "inbox");
        upsert_message(&c, &m).unwrap();
        m.is_read = true;
        upsert_message(&c, &m).unwrap();
        let q = MessageQuery { folder_kind: "inbox".into(), ..Default::default() };
        let rows = list_messages(&c, &q).unwrap();
        assert_eq!(rows.len(), 1);
        assert!(rows[0].is_read);
    }

    #[test]
    fn same_provider_id_in_two_accounts_does_not_collide_and_account_scope_works() {
        let c = db::open_memory();
        let a = acct(&c, ProviderKind::Gmail, "a@example.com");
        let b = acct(&c, ProviderKind::Outlook, "b@example.com");
        upsert_message(&c, &msg(&a.id, "same", 10, "inbox")).unwrap();
        upsert_message(&c, &msg(&b.id, "same", 20, "inbox")).unwrap();
        let all = MessageQuery { folder_kind: "inbox".into(), ..Default::default() };
        assert_eq!(list_messages(&c, &all).unwrap().len(), 2);
        let only_a = MessageQuery { account_id: Some(a.id.clone()), ..all };
        let rows = list_messages(&c, &only_a).unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].account_id, a.id);
    }

    #[test]
    fn keyset_pagination_walks_every_row_once_even_with_equal_dates() {
        let c = db::open_memory();
        let a = acct(&c, ProviderKind::Gmail, "a@example.com");
        for i in 0..25 {
            upsert_message(&c, &msg(&a.id, &format!("p{i}"), 1000 - (i / 5), "inbox")).unwrap();
        }
        let mut seen = vec![];
        let mut after = None;
        loop {
            let page = list_messages(&c, &MessageQuery { folder_kind: "inbox".into(), after: after.clone(), limit: Some(7), ..Default::default() }).unwrap();
            if page.is_empty() { break; }
            after = page.last().map(|m| (m.date_ms, m.id.clone()));
            seen.extend(page.into_iter().map(|m| m.id));
        }
        assert_eq!(seen.len(), 25);
        seen.sort();
        seen.dedup();
        assert_eq!(seen.len(), 25);
    }

    #[test]
    fn removing_an_account_cascades_and_leaves_others() {
        let c = db::open_memory();
        let a = acct(&c, ProviderKind::Gmail, "a@example.com");
        let b = acct(&c, ProviderKind::Gmail, "b@example.com");
        upsert_message(&c, &msg(&a.id, "1", 1, "inbox")).unwrap();
        upsert_message(&c, &msg(&b.id, "1", 1, "inbox")).unwrap();
        enqueue_action(&c, &a.id, None, "archive", "{}").unwrap();
        remove_account(&c, &a.id).unwrap();
        let rows = list_messages(&c, &MessageQuery { folder_kind: "inbox".into(), ..Default::default() }).unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].account_id, b.id);
        assert_eq!(count_pending(&c).unwrap(), 0);
        assert!(matches!(remove_account(&c, &a.id), Err(AppError::NotFound)));
    }

    #[test]
    fn settings_and_pending_actions_persist() {
        let c = db::open_memory();
        assert_eq!(get_setting(&c, "theme").unwrap(), None);
        set_setting(&c, "theme", "light").unwrap();
        set_setting(&c, "theme", "dark").unwrap();
        assert_eq!(get_setting(&c, "theme").unwrap().as_deref(), Some("dark"));
        let a = acct(&c, ProviderKind::Gmail, "a@example.com");
        enqueue_action(&c, &a.id, Some("m1"), "set_read", "{\"read\":true}").unwrap();
        assert_eq!(count_pending(&c).unwrap(), 1);
    }
}
