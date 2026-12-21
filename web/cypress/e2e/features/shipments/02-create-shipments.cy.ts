describe('02-Create Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.login('admin', 'password');
  });

  it('should create a new shipment successfully', () => {
    cy.get('[data-testid="add-shipment-btn"]').click();
    cy.get('[data-testid="shipment-customer"]').type('John Doe');
    cy.get('[data-testid="shipment-address"]').type('123 Main St');
    cy.get('[data-testid="shipment-weight"]').type('1.5');
    cy.get('[data-testid="submit-shipment"]').click();
    
    cy.get('[data-testid="shipment-success-msg"]').should('be.visible');
    cy.get('[data-testid="shipments-list"]').should('contain', 'John Doe');
  });
});
