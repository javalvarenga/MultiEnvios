// @ts-nocheck
describe('Auth Flow', () => {
  it('should allow login with valid credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('demo@multienvios.gt');
    cy.get('input[type="password"]').type('demo123');
    cy.get('button').contains('Ingresar').click();
    cy.url().should('not.include', '/login');
  });

  it('should show error with invalid credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('wrong@example.com');
    cy.get('input[type="password"]').type('wrongpass');
    cy.get('button').contains('Ingresar').click();
    cy.contains('Credenciales inválidas').should('be.visible');
  });
});
