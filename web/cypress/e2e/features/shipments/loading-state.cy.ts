// @ts-nocheck
describe('Shipments Loading State', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should show loading state when loading shipments', () => {
    // Intercept the API call to slow it down so we can see the loading state
    cy.intercept('GET', '**/guides*', (req) => {
      req.reply({
        delay: 500,
        body: []
      });
    }).as('getGuides');

    cy.contains('Envíos').click();
    
    // Check if the loading indicator is visible using data-testid
    cy.get('[data-testid="shipments-loading"]').should('be.visible');
    
    cy.wait('@getGuides');
  });
});
