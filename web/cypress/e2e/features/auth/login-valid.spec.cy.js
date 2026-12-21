describe('Login Flow - Valid Access', () => {
  it('should log in successfully with valid credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[type="password"]').clear().type('demo123');
    cy.get('button').contains('Ingresar').click();
    
    // Verify successful login by checking if we are redirected or see the dashboard
    cy.url().should('not.include', '/login');
    cy.contains('Dashboard').should('be.visible');
  });
});
