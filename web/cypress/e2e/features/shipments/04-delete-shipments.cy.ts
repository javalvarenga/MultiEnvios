describe('04-Delete Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.login('admin', 'password');
  });

  it('should delete a shipment', () => {
    cy.get('[data-testid="shipment-item"]').first().within(() => {
      cy.get('[data-testid="delete-shipment-btn"]').click();
    });
    
    cy.get('[data-testid="confirm-delete"]').click();
    cy.get('[data-testid="shipment-success-msg"]').should('be.visible');
    // Verify it is no longer in the list
    cy.get('[data-testid="shipment-item"]').first().should('not.contain', 'Deleted Shipment');
  });
});
