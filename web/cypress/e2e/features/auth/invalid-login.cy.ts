describe('Autenticación - Credenciales Inválidas', () => {
  it('debe mostrar un mensaje de error al ingresar credenciales incorrectas', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('wrong@user.com');
    cy.get('input[placeholder="Contraseña"]').clear().type('wrongpass');
    cy.get('button').contains('Ingresar').click();
    
    // Ant Design usa .ant-message-error para los mensajes de error
    cy.get('.ant-message-error').should('be.visible').and('contain', 'Credenciales inválidas');
  });

  it('debe mostrar un mensaje de error si los campos están vacíos', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear();
    cy.get('input[placeholder="Contraseña"]').clear();
    cy.get('button').contains('Ingresar').click();
    
    cy.get('.ant-message-error').should('be.visible').and('contain', 'Ingrese email y contraseña');
  });
});
