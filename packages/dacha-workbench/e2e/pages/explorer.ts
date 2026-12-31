import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

const MULTI_SELECT_MODIFIER =
  process.platform === 'darwin' ? 'Meta' : 'Control';

type ExplorerTab = 'Scenes' | 'Templates' | 'Assets';

interface SelectOptions {
  /** Adds the node to the selection instead of replacing it. */
  add?: boolean;
}

/**
 * The explorer panel: the scenes, templates and assets trees and their toolbar.
 * Nodes are found by their exact title.
 */
export class Explorer {
  constructor(private readonly window: Page) {}

  async openTab(name: ExplorerTab): Promise<void> {
    await this.window.getByRole('tab', { name }).click();
  }

  /** The tree nodes titled exactly `title`. */
  nodes(title: string): Locator {
    return this.window
      .getByTestId('explorer-tree-node')
      .filter({ has: this.window.getByText(title, { exact: true }) });
  }

  /** The center of a deeply nested row can land on its indentation. */
  nodeTitle(title: string): Locator {
    return this.nodes(title).getByTestId('explorer-tree-node-title');
  }

  /** The titles of the selected nodes. */
  selectedNodes(): Locator {
    return this.window.locator(
      '[data-testid="explorer-tree-node-title"][data-selected="true"]',
    );
  }

  async dragInto(source: Locator, parent: Locator): Promise<void> {
    const row = await parent.boundingBox();
    if (!row) {
      throw new Error('Expected a visible destination row');
    }
    // Ant Tree maps the upper half to the previous row. Drop below the
    // midpoint and to the right to nest inside a collapsed row.
    await source.dragTo(parent, {
      sourcePosition: { x: 8, y: row.height / 2 },
      targetPosition: { x: row.width - 8, y: row.height * 0.65 },
    });
  }

  async expand(title: string): Promise<void> {
    await this.setExpanded(title, true);
  }

  async collapse(title: string): Promise<void> {
    await this.setExpanded(title, false);
  }

  async select(
    title: string,
    { add = false }: SelectOptions = {},
  ): Promise<void> {
    const node = this.nodeTitle(title);
    await node.click({ modifiers: add ? [MULTI_SELECT_MODIFIER] : [] });

    if (!add) {
      await expect(node).toHaveAttribute('data-selected', 'true');
    }
  }

  /** Opens each ancestor and selects the last node once the tree has expanded. */
  async selectBranch(branch: string[]): Promise<void> {
    for (const [index, ancestor] of branch.slice(0, -1).entries()) {
      await expect(async () => {
        await this.expand(ancestor);
        await expect(this.nodes(branch[index + 1])).toBeVisible({
          timeout: 800,
        });
      }).toPass({ timeout: 6000 });
    }
    await this.select(branch[branch.length - 1]);
  }

  /** Expands the node and selects it. */
  async open(title: string): Promise<void> {
    await this.expand(title);
    await this.select(title);
  }

  /** Adds an actor to the scene and waits for it in the tree. */
  async addActor(scene: string, name = 'Actor'): Promise<void> {
    await this.select(scene);
    await this.selectedAction('Add New Actor');
    await expect(this.nodes(name)).toHaveCount(1);
  }

  async addScene(): Promise<void> {
    await this.window.getByTitle('Add New Scene').click();
  }

  async addTemplate(): Promise<void> {
    await this.window.getByTitle('Add New Template').click();
  }

  async openRestoreMenu(parent: string): Promise<void> {
    await this.nodeTitle(parent).click({ button: 'right' });
    const restore = this.window.getByRole('menuitem', {
      name: 'Restore child',
    });

    // Hovering while the menu scales can move the row out from under the pointer.
    await expect
      .poll(() =>
        restore.evaluate(
          (row: HTMLElement) =>
            Math.round(row.getBoundingClientRect().height) === row.offsetHeight,
        ),
      )
      .toBe(true);
    await restore.hover();
  }

  async addAsset(kind: string): Promise<void> {
    await this.window.getByTitle('Add New Asset').click();
    await this.window.getByRole('menuitem', { name: kind }).click();
  }

  private async selectedAction(label: string): Promise<void> {
    await this.selectedNodes().last().click({ button: 'right' });
    await this.window
      .getByRole('menuitem', { name: label, exact: true })
      .click();
  }

  async pasteOnBackground(): Promise<void> {
    const background = this.window
      .getByRole('tabpanel')
      .filter({ has: this.window.getByRole('tree') })
      .getByRole('presentation')
      .first();
    const bounds = await background.boundingBox();
    if (!bounds) {
      throw new Error('Expected the Explorer background');
    }
    await background.click({
      button: 'right',
      position: { x: 8, y: bounds.height - 4 },
    });
    await this.window.getByRole('menuitem', { name: 'Paste' }).click();
  }

  async copy(): Promise<void> {
    await this.selectedAction('Copy');
  }

  async cut(): Promise<void> {
    await this.selectedAction('Cut');
  }

  async paste(): Promise<void> {
    await this.selectedAction('Paste');
  }

  async delete(): Promise<void> {
    await this.selectedAction('Delete');
  }

  private async setExpanded(title: string, expanded: boolean): Promise<void> {
    const switcher = this.nodes(title).locator('.ant-tree-switcher');
    const isOpen = await switcher.evaluate((element) =>
      element.classList.contains('ant-tree-switcher_open'),
    );
    if (isOpen !== expanded) {
      await switcher.click();
    }
  }
}
