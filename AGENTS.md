# Project rules
- Preserve legacy authentication while verifying its tokens server-side for Lovable Cloud wallet operations; never trust a browser-supplied user ID.
- Tool pricing dialogs display prices independently of wallet availability; paid and trial actions require a successful server status check.
- Keep shared AI-history and upload-purpose validation in `src/lib/security-input.ts` so every server boundary applies the same filters.
- Run paid design and AI-generation ledger changes through verified server identities and service-only transactions to prevent client-forged purchases or credits.
- Serve shared catalog and match data through narrowly projected public views while keeping source rows owner- or staff-scoped.
- Store unique user reactions and derive displayed counts in database triggers so clients cannot forge totals.
- Keep payment proof files private and owner-scoped; use staff-only review and atomic database approvals for wallet credits.