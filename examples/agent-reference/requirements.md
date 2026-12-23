# Reference requirements analysis
Curated offline reference. Not a recorded model run.

| Requirement | Finding | Question |
|---|---|---|
| R-2 | Synthetic diff removes lookup of existing entry before insert. | Is the server key unique per worker? R-2 and R-4 specify scope. |
| R-3 | Synthetic diff removes overlap rejection. | Are adjacent entries allowed? R-3 explicitly says yes. |
| R-5 | Diff does not show date validation. | Is it preserved in the final handler? Verify, do not assume removal. |
| R-6 | UI impact of a response loss is not fully specified. | Should offline persistence be covered in a later feature? |
