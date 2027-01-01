// @ts-check
/*
 * Shared TypeDoc theme for the engine and Workbench API reference.
 * Workbench pages show examples and props before long TypeScript signatures.
 *
 * The `dacha` theme drops the code block typedoc prints at the top of every
 * interface and object type page (`interface World { ... }` with every member).
 * World, Scene and the other classes exported only as types render as
 * interfaces, and for them that block filled a screen before the description
 * of any member. The member list below it shows the same members, documented.
 */
import {
  DefaultTheme,
  DefaultThemeRenderContext,
  JSX,
  ReflectionKind,
} from 'typedoc';

/** @typedef {import('typedoc').DeclarationReflection} DeclarationReflection */

const element = JSX.createElement;

/**
 * Keep the full type available below the description and examples.
 * @param {string} title
 * @param {JSX.Children} content
 */
const renderTypeDetails = (title, content) =>
  element(
    'details',
    { class: 'dacha-type-details' },
    element('summary', null, title),
    content,
  );

/**
 * @param {DefaultThemeRenderContext} context
 * @param {import('typedoc').SignatureReflection} signature
 */
const renderSignature = (context, signature) =>
  renderTypeDetails(
    'TypeScript signature',
    element(
      'div',
      { class: 'tsd-signature' },
      context.memberSignatureTitle(signature),
    ),
  );

/**
 * Read the Props interface or an inline object. Labelled controls combine
 * their input props with Omit<LabelledProps, 'children'>.
 * @param {import('typedoc').SomeType} type
 * @returns {DeclarationReflection[]}
 */
const getComponentProps = (type) => {
  if (type.type === 'intersection') {
    return type.types.flatMap(getComponentProps);
  }

  if (type.type === 'reflection') {
    return type.declaration.getProperties();
  }

  if (type.type !== 'reference') {
    return [];
  }

  if (type.name === 'Omit') {
    const [source, key] = type.typeArguments ?? [];
    if (source && key?.type === 'literal') {
      return getComponentProps(source).filter(
        (prop) => prop.name !== key.value,
      );
    }
  }

  return type.reflection?.isDeclaration()
    ? type.reflection.getProperties()
    : [];
};

/**
 * Tree repeats its shared props in both expansion modes. TypeDoc turns
 * forbidden props like `title?: never` into optional undefined properties.
 * @param {DefaultThemeRenderContext} context
 * @param {import('typedoc').SomeType} type
 */
const renderComponentProps = (context, type) => {
  const variants = type.type === 'union' ? type.types : [type];
  /** @type {Map<string, { prop: DeclarationReflection, count: number }>} */
  const props = new Map();

  for (const variant of variants) {
    for (const prop of getComponentProps(variant)) {
      if (prop.type?.type === 'intrinsic' && prop.type.name === 'undefined') {
        continue;
      }

      const count = props.get(prop.name)?.count ?? 0;
      props.set(prop.name, { prop, count: count + 1 });
    }
  }

  const ordered = [...props.values()]
    .map(({ prop, count }) => ({
      prop,
      optional: prop.flags.isOptional || count < variants.length,
    }))
    .sort((a, b) => Number(a.optional) - Number(b.optional));

  const rows = ordered.map(({ prop, optional }) => {
    const id = context.slugger.slug(prop.name);
    context.page.pageHeadings.push({
      link: `#${id}`,
      text: prop.name,
      kind: ReflectionKind.Property,
    });

    // Section describes the accepted children in prose. The full signature
    // includes ReactElement's expanded default type arguments twice.
    const showType =
      context.model.name !== 'Section' || prop.name !== 'children';

    return element(
      'div',
      { id },
      element(
        'dt',
        null,
        element('code', null, prop.name),
        element('span', null, optional ? 'Optional' : 'Required'),
        showType && element('div', null, context.type(prop.type)),
      ),
      element('dd', null, context.commentSummary(prop)),
    );
  });

  if (rows.length) {
    return element('dl', { class: 'dacha-props' }, rows);
  }
};

class DachaThemeRenderContext extends DefaultThemeRenderContext {
  /** @param {ConstructorParameters<typeof DefaultThemeRenderContext>} args */
  constructor(...args) {
    super(...args);
    this.reflectionPreview = () => undefined;

    const model = this.model;
    if (model.parent?.name !== 'dacha-workbench' || !model.isDeclaration()) {
      return;
    }

    if (model.kindOf(ReflectionKind.Interface)) {
      this.configureInterface(model);
    } else if (
      model.kindOf(ReflectionKind.Function) &&
      /^[A-Z]/.test(model.name)
    ) {
      this.configureComponent(model);
    }
  }

  /** @param {DeclarationReflection} component */
  configureComponent(component) {
    if (component.signatures?.length !== 1) {
      return;
    }

    const [signature] = component.signatures;
    const props = signature.parameters?.[0]?.type;
    if (!props) {
      return;
    }

    this.header = () =>
      element(
        'div',
        { class: 'tsd-page-title' },
        this.breadcrumbs(component),
        element('h1', null, 'Component ', component.name),
      );

    // The full React signature can take several screens for a union of props.
    const memberSignatures = this.memberSignatures;
    this.memberSignatures = () => {
      const list = renderComponentProps(this, props);
      if (!list) {
        return memberSignatures(component);
      }

      return element(
        'div',
        { class: 'dacha-component', id: this.getAnchor(signature) },
        this.commentSummary(signature),
        this.commentTags(signature),
        signature.typeParameters &&
          this.typeParameters(signature.typeParameters),
        element(
          'h2',
          null,
          'Props',
          props.type === 'reference' && this.type(props),
        ),
        list,
        renderSignature(this, signature),
      );
    };
  }

  /**
   * Keep the original declarations and anchors for expanded Workbench types.
   * @param {DeclarationReflection} model
   */
  configureInterface(model) {
    if (model.name !== 'WidgetProject' && model.name !== 'WidgetSchema') {
      return;
    }

    const memberDeclaration = this.memberDeclaration;
    this.memberDeclaration = (prop) => {
      const { type } = prop;
      let details;
      if (
        model.name === 'WidgetProject' &&
        type?.type === 'reflection' &&
        type.declaration.getChildByName('all')
      ) {
        // The documented member list already includes the full collection type.
        details = renderTypeDetails(
          'Collection type',
          this.typeDeclaration(prop, type),
        );
      } else if (
        model.name === 'WidgetSchema' &&
        prop.name === 'icon' &&
        type?.type === 'union'
      ) {
        details = renderTypeDetails(
          `All ${type.types.length} icon names`,
          element('div', { class: 'tsd-signature' }, this.type(type)),
        );
      } else {
        return memberDeclaration(prop);
      }

      return element(
        JSX.Fragment,
        null,
        this.commentSummary(prop),
        this.commentTags(prop),
        details,
      );
    };

    if (model.name !== 'WidgetProject') {
      return;
    }

    const memberSignatures = this.memberSignatures;
    this.memberSignatures = (member) => {
      if (member.name !== 'actors' || member.signatures?.length !== 1) {
        return memberSignatures(member);
      }

      const [signature] = member.signatures;
      return element(
        'div',
        { id: this.getAnchor(signature) },
        this.commentSummary(signature),
        this.commentTags(signature),
        renderSignature(this, signature),
      );
    };
  }
}

class DachaTheme extends DefaultTheme {
  ContextClass = DachaThemeRenderContext;

  /** @param {import('typedoc').ProjectReflection} project */
  buildNavigation(project) {
    // Keep the module's catalog link and children under the category label.
    return super.buildNavigation(project).map((group) => {
      const item = group.children?.[0];
      if (
        group.text === 'Workbench' &&
        group.children?.length === 1 &&
        item?.text === 'dacha-workbench'
      ) {
        return { ...item, text: group.text };
      }

      return group;
    });
  }

  /** @param {import('typedoc').Reflection} reflection */
  getReflectionClasses(reflection) {
    const classes = super.getReflectionClasses(reflection);
    // TypeDoc includes the module in search results but omits the project.
    let owner = reflection;
    while (owner.parent && !owner.parent.isProject()) {
      owner = owner.parent;
    }

    if (owner.kindOf(ReflectionKind.Module)) {
      return classes;
    }
    return `${classes} dacha-engine`.trim();
  }
}

/** @param {import('typedoc').Application} app */
export const load = (app) => {
  app.renderer.defineTheme('dacha', DachaTheme);
};
