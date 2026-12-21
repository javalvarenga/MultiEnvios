describe('Shipment Persistence', () => {
  it('should create a shipment and persist it after reload', () => {
    const shipmentData = {
      recipient: `Cypress Test ${Date.now()}`,
      phone: '5555-5555',
      address: '123 Test St, Zone 1, Guatemala City',
      content: 'Test Package',
      weight: 2,
      quantity: 1
    };

    // 1. Navigate to shipment creation page
    cy.visit('/shipments/new'); 

    // 2. Fill the form
    // Note: Using generic selectors based on common Ant Design structures 
    // since the components don't have data-testid yet.
    cy.get('input[placeholder="Nombre completo"]').type(shipmentData.recipient);
    cy.get('input[placeholder="+502 xxxx xxxx"]').type(shipmentData.phone);
    cy.get('input[placeholder="Calle, Zona, Ciudad"]').type(shipmentData.address);

    // Add package
    cy.get('input[placeholder="Ej: Ropa"]').type(shipmentData.content);
    cy.get('input[placeholder="0.00"]').type(shipmentData.weight.toString());
    cy.get('input[placeholder="1"]').type(shipmentData.quantity.toString());
    cy.get('button').contains('Agregar').click();

    // Submit form
    cy.get('button').contains('Generar Guía').click();

    // 3. Validate appearance in list
    // We assume the app redirects to a list or shows a success message
    cy.contains('creada con éxito').should('be.visible');
    
    // Go to the list view to verify persistence
    cy.visit('/shipments'); 
    cy.contains(shipmentData.recipient).should('be.visible');

    // 4. Persist after reload
    cy.reload();
    cy.contains(shipmentData.recipient).should('be.visible');
  });
});
