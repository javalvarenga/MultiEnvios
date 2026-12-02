import { describe, it, beforeEach } from 'cypress';

describe('Shipment Form Validations', () => {
  beforeEach(() => {
    // Asumimos que el usuario ya está logueado o que la ruta es accesible
    cy.visit('/shipments/new'); 
  });

  it('should show error messages for required fields when submitting empty', () => {
    cy.get('button').contains('Generar Guía').click();

    cy.contains('Seleccione un courier').should('be.visible');
    cy.contains('Ingrese el nombre del destinatario').should('be.visible');
    cy.contains('Ingrese el teléfono').should('be.visible');
    cy.contains('Ingrese la dirección').should('be.visible');
  });

  it('should prevent adding a package without content', () => {
    // El botón de agregar paquete no es submit del form, tiene validación propia
    cy.get('input[placeholder="Ej: Ropa"]').clear();
    cy.get('button').contains('Agregar').click();
    
    // Ant Design message.warning suele aparecer en un contenedor específico
    cy.contains('Ingrese el contenido del paquete').should('be.visible');
  });

  it('should prevent adding a package without weight or quantity', () => {
    cy.get('input[placeholder="Ej: Ropa"]').type('Ropa de invierno');
    cy.get('input[type="number"]').first().clear(); // Peso
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese el peso del paquete').should('be.visible');

    cy.get('input[type="number"]').first().type('1');
    cy.get('input[type="number"]').last().clear(); // Cantidad
    cy.get('button').contains('Agregar').click();
    cy.contains('Ingrese la cantidad').should('be.visible');
  });

  it('should disable "Generar Guía" button if no packages are added', () => {
    cy.get('button').contains('Generar Guía').should('be.disabled');
    cy.contains('Debe agregar al menos un paquete para generar la guía').should('be.visible');
  });

  it('should enable "Generar Guía" button after adding at least one package', () => {
    cy.get('input[placeholder="Ej: Ropa"]').type('Gadgets');
    cy.get('input[type="number"]').first().type('0.5');
    cy.get('input[type="number"]').last().type('1');
    cy.get('button').contains('Agregar').click();

    cy.get('button').contains('Generar Guía').should('not.be.disabled');
    cy.contains('Debe agregar al menos un paquete para generar la guía').should('not.exist');
  });
});
