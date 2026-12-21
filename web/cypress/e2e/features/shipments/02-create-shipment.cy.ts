// @ts-nocheck
describe('02 - Create Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should open the creation form and save a shipment', () => {
    cy.get('button').contains('Nuevo Envío').click();
    
    cy.get('input[name="customerName"]').type('Cypress Test User');
    cy.get('input[name="customerAddress"]').type('123 Cypress Ave');
    cy.get('select[name="courierId"]').select('1'); // ID de ejemplo
    
    cy.get('button').contains('Guardar').click();
    
    cy.contains('Envío creado exitosamente').should('be.visible');
    cy.contains('Cypress Test User').should('be.visible');
  });
});
