describe('03-Persistence', () => {
  beforeEach(() => {
    cy.visit('/login');
    cy.get('[data-testid="login-email"]').type('admin@multienvios.com');
    cy.get('[data-testid="login-password"]').type('password123');
    cy.get('[data-testid="login-button"]').click();
  });

  it('should persist shipment data after page reload', () => {
    cy.get('[data-testid="nav-shipments"]').click();
    cy.get('[data-testid="shipment-item"]').first().invoke('text').then((text) => {
      cy.reload();
      cy.get('[data-testid="shipment-item"]').first().should('contain', text);
    });
  });
});
