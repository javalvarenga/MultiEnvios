// @ts-nocheck
describe('Login - Invalid Credentials', () => {
  it('should show error message with incorrect email or password', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('wrong@example.com');
    cy.get('input[type="password"]').type('wrongpass');
    cy.get('button').contains('Ingresar').click();
    cy.contains('Credenciales inválidas').should('be.visible');
  });
});
