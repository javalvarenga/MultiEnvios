# Cypress E2E Suite - Shipment Persistence

## Coverage
This suite validates that shipments are correctly persisted in the database and remain visible after navigation and page reloads.

### Specs
- `web/cypress/e2e/features/shipments/persistence.cy.ts`:
  - **Scenario**: Create Shipment & Verify Persistence.
  - **Flow**: Login $\rightarrow$ Create Shipment $\rightarrow$ Verify in List $\rightarrow$ Page Reload $\rightarrow$ Verify again.
  - **Validation**: Ensures that the record is not just in local state but persisted in the backend.

## Execution
To run the tests headlessly:

```bash
pnpm -C web cypress:run
```

To run the tests with the Cypress UI (Open):
```bash
pnpm -C web cypress open
```
