# Ktor devAdmin test contract

Only use the disposable fixture at http://127.0.0.1:8095. Assert this baseURL before writes. Never contact an external origin or use production credentials. Use literal public fixture password dev-password-123 only with this local fixture. No traces or screenshots.
GET /admin redirects to /admin/login when signed out. Login form uses input[name=password]. Logout form action /admin/logout. New cat link /admin/cats/new. Editor names: name_LANG, description_LANG (LANG is ru, en, sr), location (IN_SHELTER), adoptionStage (FOR_ADOPTION), published (false or true). Save submits the editor and redirects to /admin/cats/{id}?msg=created or saved. Use a unique ASCII alphabetic English name. Its lowercase form is the profile slug.
Public pages /ru, /{lang}/cats and /{lang}/cats/{slug}. Catalogue anchors a.cat-card contain .cat-card-name. Profile has h1. Use an anonymous Playwright context separate from the editor.
