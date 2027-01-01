import { useState } from "react";
import { IssueRow, type IssueShow } from "../../src";
import { optionsFor, type SampleIssue, sampleIssues } from "../issues";

export const about = { group: "Issues", order: 1, height: 290, width: 960 } as const;

const show = new Set<IssueShow>(["key", "labels", "due", "assignee", "estimate"]);
const ids: SampleIssue[] = ["38", "42", "45", "31", "29", "51"];
export default function Example() {
  const [issues, setIssues] = useState(ids.map((id) => sampleIssues[id]));
  return (
    <ul>
      {issues.map((issue) => (
        <IssueRow
          key={issue.id}
          issue={issue}
          options={optionsFor(issue)}
          show={show}
          onOpen={() => {}}
          onChange={(change) =>
            setIssues(issues.map((other) => (other === issue ? { ...issue, ...change } : other)))
          }
        />
      ))}
    </ul>
  );
}
