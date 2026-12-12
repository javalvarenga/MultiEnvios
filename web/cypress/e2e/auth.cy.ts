// @ts-nocheck
describe('Auth Flow', () => {
  it('should allow login with valid credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[type="password"]').clear().type('demo123');
    cy.get('button').contains('Ingresar').click();
    cy.url().should('not.include', '/login');
  });

  it('should show error with invalid credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('wrong@example.com');
    cy.get('input[type="password"]').clear().type('wrongpass');
    cy.get('button').contains('Ingresar').click();
    cy.contains('Credenciales inválidas').should('be.visible');
  });

  it('should show error when credentials are empty', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear();
    cy.get('input[type="password"]').clear();
    cy.get('button').contains('Ingresar').click();
    cy.contains('Ingrese email y contraseña').should('be.visible');
  });

  it('should handle API error response', () => {
    cy.intercept('POST', '**/auth/login', {
      statusCode: 500,
      body: { message: 'Error interno del servidor' },
    }).as('loginError');

    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[type="password"]').clear().type('demo123');
    cy.get('button').contains('Ingresar').click();
    
    cy.wait('@loginError');
    cy.contains('Error interno del servidor').should('be.visible');
  });
});
