// @ts-nocheck
describe('Shipment Form Validations', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should show validation errors for required fields when submitting empty', () => {
    cy.contains('button', 'Generar Guía').should('be.disabled');
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese el contenido del paquete').should('be.visible');
  });

  it('should validate package fields before adding to the list', () => {
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese el contenido del paquete').should('be.visible');

    cy.get('input[placeholder="Ej: Ropa"]').type('Libros');
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese el peso del paquete').should('be.visible');

    cy.get('input[placeholder="0.00"]').type('1.5');
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese la cantidad').should('be.visible');
  });

  it('should allow adding a valid package and then validate recipient fields', () => {
    cy.get('input[placeholder="Ej: Ropa"]').type('Electrónica');
    cy.get('input[placeholder="0.00"]').type('2.0');
    cy.get('input[placeholder="1"]').type('1');
    cy.get('button').contains('Agregar').click();

    cy.contains('button', 'Generar Guía').should('not.be.disabled').click();

    cy.contains('Ingrese el nombre del destinatario').should('be.visible');
    cy.contains('Ingrese el teléfono').should('be.visible');
    cy.contains('Ingrese la dirección').should('be.visible');
  });

  it('should successfully create a shipment when all fields are valid', () => {
    cy.get('input[placeholder="Ej: Ropa"]').type('Ropa');
    cy.get('input[placeholder="0.00"]').type('1.0');
    cy.get('input[placeholder="1"]').type('1');
    cy.get('button').contains('Agregar').click();

    cy.get('input[placeholder="Nombre completo"]').type('Juan Pérez');
    cy.get('input[placeholder="+502 xxxx xxxx"]').type('5555-5555');
    cy.get('input[placeholder="Calle, Zona, Ciudad"]').type('Calle Falsa 123, Zona 1, Ciudad');

    cy.contains('button', 'Generar Guía').click();
    cy.contains('creada con éxito').should('be.visible');
  });
});
