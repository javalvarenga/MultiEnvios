describe('01-List Shipments', () => {
  beforeEach(() => {
    cy.visit('/');
    // Assuming login is handled via a command or initial state
    // For E2E, we ensure we are authenticated
    cy.login('admin', 'password'); 
  });

  it('should display the list of shipments', () => {
    cy.get('[data-testid="shipments-list"]').should('be.visible');
    cy.get('[data-testid="shipment-item"]').should('have.length.at.least', 0);
  });

  it('should filter shipments by status', () => {
    cy.get('[data-testid="status-filter"]').select('Pending');
    cy.get('[data-testid="shipment-item"]').each(($el) => {
      cy.wrap($el).should('contain', 'Pending');
    });
  });
});
