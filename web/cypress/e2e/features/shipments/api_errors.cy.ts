describe('API Error Handling in UI', () => {
  beforeEach(() => {
    cy.visit('/shipments');
  });

  it('should display error message when API fails to create guide', () => {
    // Mock API failure
    cy.intercept('POST', '**/guides', {
      statusCode: 500,
      body: { message: 'Internal Server Error' },
    }).as('createGuide');

    // Fill required fields
    cy.get('input[placeholder="Nombre completo"]').type('Error Test');
    cy.get('input[placeholder="+502 xxxx xxxx"]').type('12345678');
    cy.get('input[placeholder="Calle, Zona, Ciudad"]').type('Direccion Test');
    
    // Add a package
    cy.get('input[placeholder="Ej: Ropa"]').type('Test Item');
    cy.get('input[placeholder="0.00"]').type('1');
    cy.get('input[placeholder="1"]').type('1');
    cy.get('button').contains('Agregar').click();

    cy.get('button[type="submit"]').click();

    cy.wait('@createGuide');
    cy.contains('No se pudo crear la guía').should('be.visible');
  });
});
