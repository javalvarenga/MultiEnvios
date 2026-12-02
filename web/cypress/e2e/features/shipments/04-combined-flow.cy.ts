describe('04-Combined Regression Flow', () => {
  it('should perform full flow: login -> shipments list', () => {
    cy.visit('/login');
    cy.get('[data-testid="login-email"]').type('admin@multienvios.com');
    cy.get('[data-testid="login-password"]').type('password123');
    cy.get('[data-testid="login-button"]').click();
    
    cy.url().should('include', '/dashboard');
    cy.get('[data-testid="nav-shipments"]').click();
    cy.url().should('include', '/shipments');
    cy.get('[data-testid="shipment-item"]').should('be.visible');
  });
});
