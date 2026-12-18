---
name: hostinger-mail-api
description: Hostinger Mail API for Python (hostinger_mail_api SDK): read, search, send, move and delete mail, flags, folders, quota and message.received webhooks on Hostinger Email mailboxes.
compatibility: coding-agent
---

# Hostinger Mail API (Python)

HTTPS API for what is **inside** a Hostinger Email mailbox. Base URL `https://api.mail.hostinger.com`. This is a different API from developers.hostinger.com: different base URL and different tokens, and neither accepts the other's.

- Docs: https://docs.hostinger.com/emails/mail-api
- SDK: https://github.com/hostinger/mail-api-python-sdk (PyPI `hostinger_mail_api`, Python 3.11+)

## Setup

```bash
python3 -m venv venv && source venv/bin/activate
pip install hostinger_mail_api
```

Token: hPanel → Emails → domain → Agentic mail → API → create token. Keep it in `HOSTINGER_MAIL_API_TOKEN`.

```python
import os
import hostinger_mail_api
from hostinger_mail_api.rest import ApiException

configuration = hostinger_mail_api.Configuration(access_token=os.environ["HOSTINGER_MAIL_API_TOKEN"])

with hostinger_mail_api.ApiClient(configuration) as api_client:
    account = hostinger_mail_api.AccountApi(api_client).get_current_account()
    for mailbox in account.data.mailboxes:
        print(mailbox.resource_id, mailbox.address)   # AC1a2b3c4d5e6f7g
```

Every other call takes `mailbox_resource_id`: the `resource_id` from above, **not** the email address. Resolve it once and cache it.

## Shape of the API

Classes: `AccountApi` (1 op), `FoldersApi` (4), `MessagesApi` (13), `SendApi` (1), `WebhooksApi` (7), `QuotaApi` (1), `FeedbackApi` (1).

Responses wrap the payload in `data`; lists add `pagination` (`page`, `perPage`, `total`, …). List calls take `page` (1-based) and `per_page` (max 100).

## Send

```python
import base64
from hostinger_mail_api.models.v1_send_request import V1SendRequest
from hostinger_mail_api.models.v1_send_attachment import V1SendAttachment
from hostinger_mail_api.models.v1_send_message_ref import V1SendMessageRef

req = V1SendRequest(
    to=["someone@example.com"],
    subject="Hello",
    text="plain body",
    html="<p>html body</p>",
    display_name="Automation",
    attachments=[
        V1SendAttachment(
            filename="report.pdf",
            content=base64.b64encode(open("report.pdf", "rb").read()).decode(),  # content is base64 by default
            content_type="application/pdf",                                       # not inferred from filename
        )
    ],
    in_reply_to=V1SendMessageRef(uid=1234, folder="INBOX"),  # object, not the Message-ID string
    # forward_of=V1SendMessageRef(uid=1234, folder="INBOX"),  # mutually exclusive with in_reply_to
)

hostinger_mail_api.SendApi(api_client).send_email(mailbox_resource_id, req)  # 204; copy saved to INBOX.Sent
```

At least one of `to`, `cc`, `bcc` is required. Without `text` and `html` the message is sent bodyless.

## Read and search

```python
from datetime import date
from hostinger_mail_api.models.v1_folder_messages_search_request import V1FolderMessagesSearchRequest

messages = hostinger_mail_api.MessagesApi(api_client)

page = messages.list_messages(mailbox_resource_id, "INBOX", page=1, per_page=25, sort="-uid")
for m in page.data:
    print(m.uid, m.subject, m.var_from.address, m.unseen, m.flags)

filters = V1FolderMessagesSearchRequest(subject="invoice", since=date(2026, 1, 1), flags=["\\Seen"])
hits = messages.search_messages(mailbox_resource_id, "INBOX", v1_folder_messages_search_request=filters)

body = messages.get_message_text(mailbox_resource_id, "INBOX", uid)          # rendered text + html
raw = messages.get_message_source(mailbox_resource_id, "INBOX", uid)         # RFC822 bytes
blob = messages.get_message_attachment(mailbox_resource_id, "INBOX", uid, attachment_id)  # bytearray
```

- `list_messages` has no filtering: use `search_messages` (`POST /search`).
- Search: `subject`/`from`/`to`/`cc`/`body` are OR-combined; `since`, `before`, `flags`, `uid`, `header`, `larger`, `smaller`, `text` are AND-combined.
- `sort` is `uid`, `date` or `size`, `-` prefix for descending (default `-uid`).
- Message model: `uid`, `path`, `date`, `flags`, `unseen`, `size`, `subject`, `var_from`, `to`, `cc`, `bcc`, `message_id`, `in_reply_to`, `attachments`.
- Flags: `update` via `patch_message(mailbox_resource_id, folder, uid, V1FolderMessagesFlagsRequest(...))`; bulk via `update_message_flags` (207 = partial, see per-UID result).
- Also: `move_message`, `move_messages`, `delete_message`, `delete_messages`, `delete_all_messages`, `get_message`; folders via `FoldersApi.list_folders/create_folder/update_folder/delete_folder`; storage via `QuotaApi.get_quota`.

## Webhooks (`message.received`)

```python
from hostinger_mail_api.models.v1_webhooks_create_request import V1WebhooksCreateRequest

hooks = hostinger_mail_api.WebhooksApi(api_client)
created = hooks.create_webhook(
    mailbox_resource_id,
    V1WebhooksCreateRequest(
        name="Inbound mail",
        events=["message.received"],     # only supported event
        url="https://example.com/hooks/inbound",   # public HTTPS, no IPs or internal hosts
        status="active",                 # active | paused (only active delivers)
    ),
)
secret = created.data.secret         # returned once, never again
```

- Deliveries are `POST` with `Authorization: Bearer <secret>`: verify it before trusting the body. Rotate with `regenerate_webhook_secret` (also one-time).
- `test_webhook` sends a live test delivery; `list_webhooks`, `get_webhook`, `update_webhook`, `delete_webhook` manage them.
- Webhook payloads are pushed, not pulled: for "tell me when mail arrives", prefer a webhook over polling.

## Pitfalls

- Unwrap `response.data` (and `response.pagination` for lists): the SDK returns the envelope object, not your payload.
- Wrap calls in `try/except ApiException` (`hostinger_mail_api.rest.ApiException`): `401` bad token, `403` token not scoped to that mailbox, `404` unknown mailbox/folder/uid, `422` validation with a `params` map of field → messages, `429` rate limited (back off), `500`/`502`/`504` server or upstream failure (retry with backoff).
- Attachment `content` is base64-encoded by default; pass raw `bytes` only with `encoding` set accordingly.
- Folder paths are IMAP style: `INBOX`, `INBOX.Sent`, `INBOX.Drafts`; URL-encode them in raw HTTP calls.
- `os` is imported in examples for `os.environ`: the upstream README snippet omits it.
