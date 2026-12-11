describe('Login Flow - Invalid Credentials', () => {
  it('should show error message with incorrect credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('wrong@multienvios.gt');
    cy.get('input[type="password"]').clear().type('wrongpass');
    cy.get('button').contains('Ingresar').click();
    
    // Ant Design messages usually appear in a portal, check for the error message
    cy.contains('Credenciales inválidas').should('be.visible');
  });
});
