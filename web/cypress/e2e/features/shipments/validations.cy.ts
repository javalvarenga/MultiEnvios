describe('Shipment Form Validations', () => {
  beforeEach(() => {
    cy.visit('/shipments'); // Asumiendo que la ruta es /shipments
  });

  it('should show errors for required fields when submitting empty form', () => {
    cy.get('button[type="submit"]').click();
    
    cy.contains('Ingrese el nombre del destinatario').should('be.visible');
    cy.contains('Ingrese el teléfono').should('be.visible');
    cy.contains('Ingrese la dirección').should('be.visible');
    cy.contains('Seleccione un courier').should('be.visible');
  });

  it('should prevent adding a package without content', () => {
    cy.get('input[placeholder="Ej: Ropa"]').clear().type(' ');
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese el contenido del paquete').should('be.visible');
  });

  it('should prevent adding a package without weight', () => {
    cy.get('input[placeholder="Ej: Ropa"]').type('Ropa');
    cy.get('input[placeholder="0.00"]').clear();
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese el peso del paquete').should('be.visible');
  });

  it('should prevent adding a package without quantity', () => {
    cy.get('input[placeholder="Ej: Ropa"]').type('Ropa');
    cy.get('input[placeholder="0.00"]').type('1.5');
    cy.get('input[placeholder="1"]').clear();
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese la cantidad').should('be.visible');
  });

  it('should disable submit button if no packages are added', () => {
    cy.get('button[type="submit"]').should('be.disabled');
    cy.contains('Debe agregar al menos un paquete para generar la guía').should('be.visible');
  });
});
