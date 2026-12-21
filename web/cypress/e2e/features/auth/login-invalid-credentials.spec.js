describe('Login Flow - Invalid Credentials', () => {
  it('should show an error message with invalid credentials', () => {
    cy.visit('/');
    
    cy.get('input[placeholder="Correo electrónico"]').clear().type('wrong@user.com');
    cy.get('input[placeholder="Contraseña"]').clear().type('wrongpass');
    
    cy.get('button').contains('Ingresar').click();
    
    // Ant Design messages are usually in .ant-message-notice-content
    cy.get('.ant-message-notice-content').should('be.visible')
      .and('contain', 'Credenciales inválidas');
  });
});
