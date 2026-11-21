import type React from "react";
import type { HTMLAttributes } from "react";
import styled from "styled-components";
import { FilterNames, type Filters } from "../../constants/filters";
import { Container } from "../container";

type TabProps = { selected?: boolean };
/* The chip recipe (spec §7.7) */
export const Tab = styled.div<TabProps & HTMLAttributes<HTMLDivElement>>`
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 15px;
  margin: 0.5em 0.5em;
  margin-left: 0;
  border-radius: var(--r-pill);
  border: 1px solid ${(props) => (props.selected ? "var(--rose)" : "var(--hairline-strong)")};
  background: ${(props) =>
    props.selected ? "color-mix(in srgb, var(--rose-fill) 14%, transparent)" : "transparent"};
  color: ${(props) => (props.selected ? "var(--ink)" : "var(--ink-muted)")};
  font-size: 14px;
  font-weight: 500;
  font-family: var(--font-sans);
  text-transform: lowercase;
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);
`;

const ProjectFilterContainer = styled(Container)`
  margin-left: 0;
`;

interface FilterProps {
  onTabClick: (tab: Filters) => void;
  selected: string;
}
export const ProjectFilter: React.FC<FilterProps> = ({ selected, onTabClick }) => (
  <ProjectFilterContainer direction="row">
    <Tab onClick={() => onTabClick(FilterNames.ALL)} selected={selected === FilterNames.ALL}>
      All
    </Tab>
    <Tab
      onClick={() => onTabClick(FilterNames.MAINTAINED)}
      selected={selected === FilterNames.MAINTAINED}
    >
      Maintained
    </Tab>
  </ProjectFilterContainer>
);
