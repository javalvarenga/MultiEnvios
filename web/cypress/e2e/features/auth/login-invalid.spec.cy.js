describe('Login Flow - Invalid Credentials', () => {
  it('should show an error message when credentials are incorrect', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('wrong@multienvios.gt');
    cy.get('input[type="password"]').clear().type('wrongpass');
    cy.get('button').contains('Ingresar').click();
    
    // Ant Design messages often appear in a portal. We check for the error message.
    cy.contains('Credenciales inválidas').should('be.visible');
  });
});
