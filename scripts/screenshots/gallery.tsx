/**
 * @file The components gallery: every component in `src/components/ui` in each of its variants and states,
 * from made-up content. It is rendered by the screenshot tool as the `components` view, so a pull request
 * that adds or changes a component can show all of them in Paper and Studio, light and dark, and the
 * accessibility run checks them too. Hover cannot be shown in a still picture, so it is not here.
 */

import {
  Bold,
  CloudDownload,
  FileText,
  Italic,
  List,
  Monitor,
  Moon,
  Plus,
  Star,
  Sun,
  Trash2,
} from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button/button";
import { ButtonLink } from "@/components/ui/button/button-link";
import type { ButtonVariant } from "@/components/ui/button/button-classes";
import { Card } from "@/components/ui/card/card";
import { DateField } from "@/components/ui/date-field/date-field";
import { CardHeader } from "@/components/ui/card/card-header";
import { Avatar } from "@/components/ui/avatar/avatar";
import { ChoiceCard } from "@/components/ui/choice-card/choice-card";
import { SegmentedControl } from "@/components/ui/segmented-control/segmented-control";
import { Swatch } from "@/components/ui/swatch/swatch";
import { ProgressBar } from "@/components/ui/progress-bar/progress-bar";
import { Steps } from "@/components/ui/steps/steps";
import { Toolbar } from "@/components/ui/toolbar/toolbar";
import { Chip } from "@/components/ui/chip/chip";
import { IconButton } from "@/components/ui/icon-button/icon-button";
import { Notice } from "@/components/ui/notice/notice";
import { Row } from "@/components/ui/row/row";
import { RowLink } from "@/components/ui/row/row-link";
import { TitleField } from "@/components/ui/title-field/title-field";
import { TextArea } from "@/components/ui/text-area/text-area";
import { TextField } from "@/components/ui/text-field/text-field";
import { Toast } from "@/components/ui/toast/toast";
import { Section } from "@/components/ui/section/section";

const VARIANTS: ButtonVariant[] = ["primary", "secondary", "ghost", "destructive"];

/**
 * Does nothing, because nobody types in a picture.
 */
const NOOP = (): void => {};

/**
 * Lays out a group of examples in a row.
 * @param props - The component props.
 * @param props.label - What the row shows, said in words.
 * @param props.children - The examples.
 * @returns The row.
 */
const Examples = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3">
    <span className="text-muted-foreground w-28 shrink-0 text-[13px]">{label}</span>
    {children}
  </div>
);

/**
 * Renders one row of buttons for a variant, in each state.
 * @param props - The component props.
 * @param props.variant - The variant.
 * @returns The row.
 */
const ButtonRow = ({ variant }: { variant: ButtonVariant }) => (
  <Examples label={variant}>
    <Button variant={variant}>Default</Button>
    <Button variant={variant} icon={CloudDownload}>
      With icon
    </Button>
    <Button variant={variant} pressed>
      Pressed
    </Button>
    <Button variant={variant} disabled>
      Disabled
    </Button>
    <Button variant={variant} busy>
      Busy
    </Button>
    <Button variant={variant} size="sm">
      Small
    </Button>
  </Examples>
);

/**
 * Renders the gallery.
 * @returns The page, which scrolls inside the window.
 */
export const ComponentsGallery = () => (
  <div className="bg-background text-foreground fixed inset-0 overflow-y-auto">
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-10">
      <h1 className="text-3xl">Components</h1>
      <Section title="Buttons">
        {VARIANTS.map((variant) => (
          <ButtonRow key={variant} variant={variant} />
        ))}
        <Examples label="Links">
          <ButtonLink href="/auth/login" variant="primary">
            Sign in
          </ButtonLink>
          <ButtonLink href="https://github.com" external>
            Opens in a new tab
          </ButtonLink>
        </Examples>
        <Examples label="Icon buttons">
          <IconButton icon={Star} label="Favourite" />
          <IconButton icon={Star} label="Favourite" pressed />
          <IconButton icon={Trash2} label="Delete" compact />
          <IconButton icon={Plus} label="Capture" variant="primary" shape="round" />
          <IconButton
            icon={Plus}
            label="Capture, unavailable"
            variant="primary"
            shape="round"
            disabled
          />
        </Examples>
      </Section>
      <Section title="Chips">
        <Examples label="Tones">
          <Chip>Neutral</Chip>
          <Chip tone="accent">Accent</Chip>
          <Chip tone="success">Synced</Chip>
          <Chip tone="warning">Waiting</Chip>
          <Chip tone="danger">Overdue</Chip>
          <Chip icon={Star}>With icon</Chip>
        </Examples>
      </Section>
      <Section title="Toolbar">
        <Toolbar label="Example formatting">
          <IconButton icon={Bold} label="Bold" pressed />
          <IconButton icon={Italic} label="Italic" />
          <IconButton icon={List} label="Bullet list" />
        </Toolbar>
      </Section>
      <Section title="Choices">
        <SegmentedControl
          label="Mode"
          value="light"
          options={[
            { value: "system", label: "System", icon: Monitor },
            { value: "light", label: "Light", icon: Sun },
            { value: "dark", label: "Dark", icon: Moon },
          ]}
          onChange={() => undefined}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <ChoiceCard
            name="gallery-choice"
            value="one"
            checked
            onChange={() => undefined}
            title="Chosen card"
            description="The one that is on."
            preview={<span className="bg-muted block h-16 rounded-lg" />}
          />
          <ChoiceCard
            name="gallery-choice"
            value="two"
            checked={false}
            onChange={() => undefined}
            title="Other card"
            description="One that is not."
            preview={<span className="bg-muted block h-16 rounded-lg" />}
          />
        </div>
        <div className="flex gap-3 p-1">
          {["terracotta", "indigo", "blue", "emerald", "graphite"].map((accent) => (
            <Swatch
              key={accent}
              name="gallery-accent"
              accent={accent}
              label={accent}
              checked={accent === "indigo"}
              onChange={() => undefined}
            />
          ))}
        </div>
      </Section>
      <Section title="Steps and progress">
        <Steps label="Example steps" steps={["Choose", "Set up", "Download"]} current={1} />
        <ProgressBar label="Example progress" value={142} max={214} />
        <ProgressBar label="Example waiting" />
      </Section>
      <Section title="Page title and rows that open">
        <TitleField value="" placeholder="Untitled" onChange={NOOP} onEnter={NOOP} />
        <ul aria-label="Pages">
          <RowLink href="#" icon={FileText} emoji="🚲" label="Bike repairs" trailing="14:05" />
          <RowLink href="#" icon={FileText} label="Untitled" quiet trailing="Yesterday" />
          <RowLink
            href="#"
            icon={FileText}
            label="Reading list"
            badge="Not published"
            trailing="09:30"
          />
        </ul>
      </Section>
      <Section title="Text field">
        <TextField label="Device name" value="iPhone" hint="A line under it." onChange={NOOP} />
      </Section>
      <Section title="Avatars">
        <Examples label="Sizes">
          <Avatar name="example-user" />
          <Avatar name="example-user" size="md" />
        </Examples>
      </Section>
      <Section title="Notices">
        <Notice>Everything here is saved on this device.</Notice>
        <Notice tone="warning">Two files have changes that were not sent yet.</Notice>
        <Notice tone="danger">Could not reach GitHub. Check the connection and try again.</Notice>
        <Notice
          action={
            <Button variant="primary" size="sm">
              Reload
            </Button>
          }
        >
          A new version of Mokaye is ready.
        </Notice>
        <Notice bar>A notice as a bar along the bottom of the screen.</Notice>
      </Section>
      <Section title="Text area">
        <TextArea
          label="Note"
          value=""
          placeholder="Write something down"
          hint="A line under it."
          onChange={NOOP}
        />
      </Section>
      <Section title="Date field">
        <DateField label="Go to a day" value="2027-01-01" onPick={NOOP} />
      </Section>
      <Section title="Toast">
        <Toast
          message="Moved “Packing list” to Trash"
          action="Undo"
          onAction={NOOP}
          onClose={NOOP}
        />
      </Section>
      <Section title="Cards and rows">
        <Card>
          <CardHeader
            title="Repository"
            description="The notes this device follows."
            action={<Chip tone="success">Up to date</Chip>}
          />
          <ul>
            <Row
              emoji="🗂️"
              label="example-user/notes"
              description="Branch main"
              trailing="214 files"
            />
            <Row emoji="🌱" label="Garden plan" trailing={<Chip>Private</Chip>} />
          </ul>
        </Card>
      </Section>
      <Section title="A section inside a card" description="The content sits in a card." card>
        <p className="text-[14px]">Settings groups are drawn like this.</p>
      </Section>
    </div>
  </div>
);
