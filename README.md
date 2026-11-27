# RSS Label Maker

Native Windows desktop label design, product management and printing application by **Razeen Secure Solution**.

- **Platform:** Windows 10 / Windows 11
- **Technology:** C# / .NET 10 / WPF
- **Data:** Local SQLite for products, templates, settings and design data
- **Account and licensing:** RSS Core
- **Repository:** `riyazamra1/RSS-Label-Maker-`

## Start here: product requirements

**[REQUIREMENTS.md](REQUIREMENTS.md) is the authoritative, approved product specification.**

It contains the complete product decisions, account and licensing rules, product fields, nutrition panel, Print on Pack behaviour, Import By / Distributed By records, pricing fields, physical layout calculations, designer, templates, printing/PDF, import/export, transliteration, SQLite, updater, acceptance criteria and AI-assisted development handoff.

For Google AI Studio or another coding assistant:
1. Upload `REQUIREMENTS.md` as project knowledge/reference context, or connect this repository if repository access is available.
2. Require the assistant to read the complete specification before editing code.
3. Ask for a requirements-to-code gap analysis against the current branch before implementing features.
4. Do not treat a requirement as implemented until code, tests and functional verification support that status.

## Important product rules

- This is a native WPF desktop application, not a WebView, Electron or browser wrapper.
- An RSS Core account is mandatory. Email verification and an active 14-day trial or paid licence are required for protected label operations. There is no permanent Free plan.
- An unverified user may access the dashboard and resend verification email, but cannot create/edit labels or use protected operations.
- RSS Core is authoritative for account, verification and licence/device entitlement. Local business/product/design data is stored in SQLite.
- Automatic English-to-Sinhala/Tamil transliteration is online, has five successful free uses and requires Premium thereafter. Manual Sinhala/Tamil entry does not consume this allowance.
- See the specification for the precise offline-session rules, printer geometry, four independent Print on Pack controls, pricing modes and update/rollback requirements.

## Build on Windows

Install the .NET 10 SDK and Visual Studio 2022 with the .NET desktop development workload, or use the .NET CLI.

```powershell
dotnet --info
dotnet restore .\RSS.LabelMaker.sln
dotnet build .\RSS.LabelMaker.sln --configuration Release
dotnet run --project .\src\RSS.LabelMaker.App\RSS.LabelMaker.App.csproj
```

## Development and release status

A successful build is not proof that account registration, verification-email delivery, password recovery, licence enforcement, physical printing, PDF output, backup/restore or automatic update/rollback works end to end. Consult the latest GitHub Actions run and test evidence, and keep unverified acceptance items marked as pending.

The account-verification/password-recovery work is tracked in [draft PR #2](https://github.com/riyazamra1/RSS-Label-Maker-/pull/2). It must remain draft and unmerged until the owner completes the required real-world acceptance tests.

## Repository workflow

- Read `REQUIREMENTS.md` before implementation.
- Inspect existing code before changing it; avoid duplicate or placeholder implementations.
- Keep secrets and provider credentials out of source control.
- Do not deploy, publish a release, merge the draft PR or modify production data without explicit approval.
- Report exact commits, build/test results and remaining manual verification.
