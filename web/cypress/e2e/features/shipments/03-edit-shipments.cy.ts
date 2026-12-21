describe('03-Edit Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.login('admin', 'password');
  });

  it('should edit an existing shipment', () => {
    cy.get('[data-testid="shipment-item"]').first().within(() => {
      cy.get('[data-testid="edit-shipment-btn"]').click();
    });
    
    cy.get('[data-testid="shipment-customer"]').clear().type('Jane Doe');
    cy.get('[data-testid="submit-shipment"]').click();
    
    cy.get('[data-testid="shipment-success-msg"]').should('be.visible');
    cy.get('[data-testid="shipments-list"]').should('contain', 'Jane Doe');
  });
});
