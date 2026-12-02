// @ts-nocheck
describe('Shipments CRUD', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should navigate to shipments and create a new shipment', () => {
    cy.contains('Envíos').click();
    cy.get('button').contains('Nuevo Envío').click();
    cy.get('input[name="customerName"]').type('Test Customer');
    cy.get('input[name="customerAddress"]').type('Test Address');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío creado exitosamente').should('be.visible');
  });

  it('should edit an existing shipment', () => {
    cy.contains('Envíos').click();
    cy.get('[data-testid="edit-shipment"]').first().click();
    cy.get('input[name="customerName"]').clear().type('Updated Customer');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío actualizado exitosamente').should('be.visible');
  });

  it('should delete a shipment', () => {
    cy.contains('Envíos').click();
    cy.get('[data-testid="delete-shipment"]').first().click();
    cy.get('button').contains('Confirmar').click();
    cy.contains('Envío eliminado exitosamente').should('be.visible');
  });
});
