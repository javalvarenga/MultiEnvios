// @ts-nocheck
describe('Shipment Persistence', () => {
  const shipmentData = {
    customer: `Cypress Customer ${Date.now()}`,
    destination: 'Guatemala City',
    weight: '1.5',
    description: 'Test shipment for persistence',
  };

  beforeEach(() => {
    cy.visit('/login');
    cy.get('[data-testid="email"]').type('admin@example.com');
    cy.get('[data-testid="password"]').type('password123');
    cy.get('[data-testid="login-button"]').click();
  });

  it('should persist shipment after creation and page reload', () => {
    // 1. Create a new shipment
    cy.visit('/shipments/create');
    cy.get('[data-testid="customer-input"]').type(shipmentData.customer);
    cy.get('[data-testid="destination-input"]').type(shipmentData.destination);
    cy.get('[data-testid="weight-input"]').type(shipmentData.weight);
    cy.get('[data-testid="description-input"]').type(shipmentData.description);
    cy.get('[data-testid="submit-shipment"]').click();

    // 2. Verify it appears in the list
    cy.visit('/shipments');
    cy.contains(shipmentData.customer).should('be.visible');

    // 3. Reload the page and verify it's still there
    cy.reload();
    cy.contains(shipmentData.customer).should('be.visible');
  });
});
