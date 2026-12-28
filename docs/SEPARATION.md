# Separation from Becoming: release order and safeguards

This is a staged Build 107 source package, not a request to automatically publish.

1. Publish and verify the separate Becoming app at its own GitHub Pages URL.
2. Open existing Praxis, export a JSON backup to a private location. Do not clear browser storage or uninstall the existing shortcut.
3. Open Becoming; accept its independent terms. In Settings, use 'Copy from Praxis on this device' if the browser shares same-origin storage, otherwise 'Import Praxis JSON backup'. iOS installed web apps may isolate storage, so backup-file import is the reliable fallback. Confirm record counts and inspect journal and module histories. Export and verify a separate Becoming backup.
4. Only after the independent app is verified and user authorizes live changes, publish Praxis Build 107. Home's Becoming launcher and progress-navigation link are removed; progress remains a non-interactive indicator. A setting explains how to access and transfer to the new app. The old store key, schema, full backup, modules/validation logic, and existing acceptance history remain intact, which preserves the historical growth data until an explicit later decision about archival.
5. Use both apps independently; no cross-app synchronization. A new record belongs to the app where it was logged.

The same-origin transfer reads the Praxis key only after user request. The standalone app never modifies Praxis. The original data remain in browser storage and original JSON backups; no personal data are included in the source repository. Same-origin app storage separation is logical rather than an encrypted security boundary. 

Do not remove the legacy records until the user has verified both independent app histories and private backup files.
