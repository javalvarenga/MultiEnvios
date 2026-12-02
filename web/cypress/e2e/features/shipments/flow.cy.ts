describe('Shipment Submission Flow', () => {
  beforeEach(() => {
    cy.visit('/shipments');
  });

  it('should allow adding multiple packages and submitting the form', () => {
    // Recipient
    cy.get('input[placeholder="Nombre completo"]').type('Juan Perez');
    cy.get('input[placeholder="+502 xxxx xxxx"]').type('5555-5555');
    cy.get('input[placeholder="Calle, Zona, Ciudad"]').type('Calle Principal, Zona 1, Ciudad Guatemala');

    // Package 1
    cy.get('input[placeholder="Ej: Ropa"]').type('Camisas');
    cy.get('input[placeholder="0.00"]').type('1.2');
    cy.get('input[placeholder="1"]').type('2');
    cy.get('button').contains('Agregar').click();

    // Package 2
    cy.get('input[placeholder="Ej: Ropa"]').type('Zapatos');
    cy.get('input[placeholder="0.00"]').type('2.5');
    cy.get('input[placeholder="1"]').type('1');
    cy.get('button').contains('Agregar').click();

    cy.get('button[type="submit"]').should('not.be.disabled').click();
    
    // Mocking successful response if needed or checking for success message
    // In a real scenario, we would cy.intercept('POST', '**/guides', { statusCode: 200, body: { trackingNumber: 'GT123456' } })
    cy.contains('creada con éxito').should('be.visible');
  });
});
