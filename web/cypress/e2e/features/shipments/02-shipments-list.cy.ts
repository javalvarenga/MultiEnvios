describe('02-Shipments List', () => {
  beforeEach(() => {
    // Assuming a custom command or session for login
    cy.visit('/login');
    cy.get('[data-testid="login-email"]').type('admin@multienvios.com');
    cy.get('[data-testid="login-password"]').type('password123');
    cy.get('[data-testid="login-button"]').click();
  });

  it('should navigate to shipments list and display items', () => {
    cy.get('[data-testid="nav-shipments"]').click();
    cy.url().should('include', '/shipments');
    cy.get('[data-testid="shipment-item"]').should('have.length.at.least', 1);
  });
});
