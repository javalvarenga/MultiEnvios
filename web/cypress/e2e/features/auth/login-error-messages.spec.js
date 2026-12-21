describe('Login Flow - Error Messages', () => {
  it('should show a validation error when fields are empty', () => {
    cy.visit('/');
    
    // Clear default values if any
    cy.get('input[placeholder="Correo electrónico"]').clear();
    cy.get('input[placeholder="Contraseña"]').clear();
    
    cy.get('button').contains('Ingresar').click();
    
    cy.get('.ant-message-notice-content').should('be.visible')
      .and('contain', 'Ingrese email y contraseña');
  });
});
