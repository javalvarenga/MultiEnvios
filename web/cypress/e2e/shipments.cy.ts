// @ts-nocheck
// Flujo real de "Nuevo envío": GuideWizard (web/src/features/shipments) envía
// la guía por POST /api/guides con recipient.department/municipality/town.
describe('Nuevo Envío: departamento, municipio y poblado', () => {
  const DEPARTMENT = 'Guatemala';
  const MUNICIPALITY = 'Mixco';
  const TOWN = 'Zona 10';

  // antd mantiene montados (ocultos) los dropdowns ya abiertos: solo se
  // eligen opciones del dropdown que está abierto.
  const option = (text) => cy.get('.ant-select-dropdown:visible .ant-select-item-option').contains(text);

  beforeEach(() => {
    // Login con las credenciales demo que trae precargadas la pantalla.
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('admin@example.com');
    cy.get('input[placeholder="Contraseña"]').clear().type('password123');
    cy.get('button').contains('Ingresar').click();
    cy.contains('Nuevo envío').click();
    cy.get('[data-testid="guide-department-select"]').should('exist');
  });

  it('mapea departamento -> municipio en cascada y exige el poblado', () => {
    // Sin departamento, el selector de municipios está deshabilitado.
    cy.get('[data-testid="guide-municipality-select"]').should('have.class', 'ant-select-disabled');

    cy.get('[data-testid="guide-department-select"]').click();
    option(DEPARTMENT).click();
    cy.get('[data-testid="guide-municipality-select"]').should('not.have.class', 'ant-select-disabled');

    // Los municipios listados son los del departamento elegido.
    cy.get('[data-testid="guide-municipality-select"]').click();
    option(MUNICIPALITY).click();

    // Al cambiar de departamento se limpian municipio y poblado.
    cy.get('[data-testid="guide-town-input"]').type(TOWN);
    cy.get('[data-testid="guide-department-select"]').click();
    option('Alta Verapaz').click();
    cy.get('[data-testid="guide-municipality-select"]').click();
    option('Cobán').click();
    cy.get('[data-testid="guide-town-input"]').should('have.value', '');

    // Sin poblado no se avanza al paso del paquete.
    cy.get('[data-testid="guide-recipient-input"]').type('Cliente Cypress');
    cy.get('[data-testid="guide-phone-input"]').type('55551234');
    cy.get('[data-testid="guide-address-input"]').type('Calle 1 Zona 1');
    cy.get('button').contains('Siguiente').click();
    cy.contains('Ingrese el poblado').should('be.visible');
    cy.get('[data-testid="guide-town-input"]').should('exist');
    cy.get('[data-testid="guide-content-input"]').should('not.exist');
  });

  it('crea la guía enviando departamento, municipio y poblado al backend', () => {
    cy.get('[data-testid="guide-department-select"]').click();
    option(DEPARTMENT).click();
    cy.get('[data-testid="guide-municipality-select"]').click();
    option(MUNICIPALITY).click();
    cy.get('[data-testid="guide-town-input"]').type(TOWN);
    cy.get('[data-testid="guide-recipient-input"]').type('Cliente Cypress');
    cy.get('[data-testid="guide-phone-input"]').type('55551234');
    cy.get('[data-testid="guide-address-input"]').type('Calle 1 Zona 1');

    cy.get('button').contains('Siguiente').click();
    cy.get('[data-testid="guide-content-input"]').type('Ropa');
    cy.get('[data-testid="guide-weight-input"]').type('2');
    cy.get('button').contains('Siguiente').click();

    // La revisión muestra los tres niveles de destino elegidos.
    cy.contains('Departamento:').should('be.visible');
    cy.contains(TOWN).should('be.visible');

    cy.intercept('POST', '**/api/guides').as('createGuide');
    cy.get('button').contains('Confirmar y Crear').click();
    cy.wait('@createGuide').then((interception) => {
      expect(interception.request.body.recipient.department).to.equal(DEPARTMENT);
      expect(interception.request.body.recipient.municipality).to.equal(MUNICIPALITY);
      expect(interception.request.body.recipient.town).to.equal(TOWN);
      expect(interception.request.body.recipient.name).to.equal('Cliente Cypress');
    });
    cy.contains('¡Guía Generada!').should('be.visible');
  });
});
