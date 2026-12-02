describe('01-Login Flow', () => {
  it('should login successfully with valid credentials', () => {
    cy.visit('/login');
    cy.get('[data-testid="login-email"]').type('admin@multienvios.com');
    cy.get('[data-testid="login-password"]').type('password123');
    cy.get('[data-testid="login-button"]').click();
    cy.url().should('include', '/dashboard');
    cy.get('[data-testid="dashboard-title"]').should('be.visible');
  });

  it('should show error on invalid credentials', () => {
    cy.visit('/login');
    cy.get('[data-testid="login-email"]').type('wrong@user.com');
    cy.get('[data-testid="login-password"]').type('wrongpass');
    cy.get('[data-testid="login-button"]').click();
    cy.get('[data-testid="login-error"]').should('be.visible');
  });
});
