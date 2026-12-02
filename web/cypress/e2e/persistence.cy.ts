// @ts-nocheck
describe('Shipments Persistence', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should persist a created shipment after page reload', () => {
    const customerName = `Persistence Test ${Date.now()}`;
    
    // 1. Create shipment
    cy.contains('Envíos').click();
    cy.get('button').contains('Nuevo Envío').click();
    cy.get('input[name="customerName"]').type(customerName);
    cy.get('input[name="customerAddress"]').type('Persistence Address');
    cy.get('button').contains('Guardar').click();
    
    // Verify immediate appearance
    cy.contains(customerName).should('be.visible');
    
    // 2. Reload page
    cy.reload();
    
    // 3. Verify persistence
    cy.contains('Envíos').click();
    cy.contains(customerName).should('be.visible');
  });
});
