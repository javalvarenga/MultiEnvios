describe('Login Flow - Valid Access', () => {
  it('should login successfully with valid credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[type="password"]').clear().type('demo123');
    cy.get('button').contains('Ingresar').click();
    
    // Assert that the user is redirected to the dashboard or sees a dashboard element
    cy.url().should('not.contain', '/login');
    cy.contains('MULTIENVÍOS GT').should('be.visible');
  });
});
