describe('Autenticación - Manejo de Errores de API', () => {
  it('debe manejar errores inesperados del servidor durante el login', () => {
    // Interceptamos la llamada de login para forzar un error 500
    cy.intercept('POST', '**/auth/login', {
      statusCode: 500,
      body: { message: 'Error interno del servidor' },
    }).as('loginError');

    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[placeholder="Contraseña"]').clear().type('demo123');
    cy.get('button').contains('Ingresar').click();

    cy.wait('@loginError');
    cy.get('.ant-message-error').should('be.visible').and('contain', 'Error interno del servidor');
  });
});
