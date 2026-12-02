// @ts-nocheck
describe('Regression Suite: Auth and Navigation', () => {
  const validUser = {
    email: 'demo@multienvios.gt',
    password: 'demo123'
  };

  beforeEach(() => {
    cy.visit('/');
  });

  it('01 - Should login successfully and navigate to shipments list', () => {
    // Step 1: Valid Login
    cy.get('input[placeholder="Correo electrónico"]').type(validUser.email);
    cy.get('input[type="password"]').type(validUser.password);
    cy.get('button').contains('Ingresar').click();

    // Verify login success: URL should change and welcome message or dashboard should appear
    cy.url().should('not.include', '/login');
    
    // Step 2: Navigate to Shipments
    // Based on typical sidebar navigation in this project
    cy.contains('Envíos').click();

    // Verify navigation to shipments list
    cy.url().should('include', '/shipments');
    cy.contains('Listado de Envíos').should('be.visible');
  });

  it('02 - Should maintain session when navigating back to dashboard', () => {
    // Login
    cy.get('input[placeholder="Correo electrónico"]').type(validUser.email);
    cy.get('input[type="password"]').type(validUser.password);
    cy.get('button').contains('Ingresar').click();

    // Go to shipments
    cy.contains('Envíos').click();
    cy.url().should('include', '/shipments');

    // Go back to Dashboard
    cy.contains('Dashboard').click();
    cy.url().should('include', '/dashboard');
    cy.get('h1').should('contain', 'Dashboard');
  });
});
