# Version 1 contract decisions

## Prediction label ownership — implemented in revision 1.1.1

- **What.** Have the ML service return the readiness label alongside its probability and score. Express persists the returned label.
- **Why.** ADG 10 and the release instructions assign both outputs to ML. SDD 8.1, 12.6 and 13 assign label derivation to Express, and SDD 12.9 omits the label from the internal response.
- **Impact.** Existing internal clients could ignore the additional response field. Keep the frozen database labels and the 75 and 50 boundaries.
- **Affected sections.** SDD 8.1, 12.6, 12.9 and 13. Revision 1.1.1 records the additive internal field.

## Email confirmation in development — corrected in Sprint 9

- **What.** Align development registration with the documented confirmation flow.
- **Why.** The approved auth service creates confirmed students in development. SDD 6.2 requires student confirmation.
- **Impact.** Existing development-mode registration tests and demo instructions assume immediate login. Production registration follows a separate code path. Sprint 9 removed the development bypass and updated its regression test.
- **Affected sections.** SDD 6.2 and 14.

## Signed SHAP factors — proposed clarification

- **What.** Specify up to three true contributions of each sign. The current implementation selects the available signed contributions.
- **Why.** A model input can have fewer than three negative or positive contributions. Filling the list would assign an incorrect direction or invent evidence.
- **Impact.** Consumers already render variable-length lists. The fixed-count release condition remains open until the clarification is accepted.
- **Affected sections.** SDD 9.5 and 14, Sprint 4 acceptance.

## Historical exclusion references — proposed clarification

- **What.** Limit the final exclusion scan to implemented features and production code paths. Allow the specification to document exclusions and prior decisions.
- **Why.** The supplied resolution register explicitly names technologies excluded by the final acceptance criterion.
- **Impact.** No schema or application change. The literal document-wide criterion remains open.
- **Affected section.** SDD 15, final criterion.

## v1.2 — Department administrator access (implemented at owner request)

The college owner requested one college-wide administrator and department-specific readers. ADG 6 and SDD 6, 11 and 12 now include department_admin, tpo_users.department and the admin student profile read endpoint. Only the bootstrap account receives the college admin role. Staff creation accepts tpo and department_admin. Existing student and placement officer access continues. Apply the two 20261204 migrations in order.

## Registration inbox correction (v1.3)
College admins can use PUT /api/admin/college-records/:id/email with previous_email and email to correct an unclaimed record. The write matches the previous email and unclaimed status atomically. This additive extension to SDD 12 allows sample addresses to be replaced with reachable inboxes while retaining email confirmation.

## v1.4 amendment to SDD 12 - College record search (implemented)

To locate students across roster pages, GET /api/admin/college-records accepts optional search for a case-insensitive partial name or USN. Department scope applies to matches and totals before pagination. Existing requests keep their previous behavior.

SDD 12 v1.5 adds AUTH_UNAVAILABLE (503) to distinguish upstream connection failures at login from invalid credentials. Successful login and existing error contracts remain compatible.
