# Pro Anima publication requirements

S1. A Russian-speaking visitor can reach a populated cat catalogue from the home page and open a cat profile. The profile heading identifies the chosen cat.
S2. A coordinator signs in, creates a draft, publishes it and later withdraws it. A visitor in a separate session sees the published cat in the catalogue and by direct profile URL in Russian, English and Serbian, with the correct localized name. Draft and withdrawn profiles return 404 and are absent from the catalogues. After logout the coordinator must sign in again.

Change under review (synthetic): reuse the same catalogue data for admin preview and the public site. Consider what could break when status changes. No such patch is assumed deployed.
