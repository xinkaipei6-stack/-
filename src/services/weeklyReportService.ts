import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  AlignmentType,
  BorderStyle,
} from 'docx';
import type { TodoItemData } from '../types/todo';

interface WeeklyPlanItem {
  id: string;
  content: string;
  done: boolean;
}

interface ReportData {
  todos: TodoItemData[];
  weeklyPlanItems: WeeklyPlanItem[];
  startMs: number;
  endMs: number;
}

function toDate(ms: number): Date {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d;
}

function fmtDate(d: Date): string {
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

const PRIORITY_MAP: Record<string, string> = { high: '高', medium: '中', low: '低' };

// 行间距 1.5 倍 = 360 twips, 两个字符缩进 = 400 twips (10pt * 2)
const LINE_SPACING = 360;
const BODY_INDENT = 400;
const BODY_FONT = 'Microsoft YaHei';
const BODY_SIZE = 20; // 10pt = 20 half-points

function bodySpacing(before = 40, after = 40) {
  return { line: LINE_SPACING, before, after };
}

function createHeading(text: string): Paragraph {
  return new Paragraph({
    spacing: { line: LINE_SPACING, before: 240, after: 120 },
    children: [
      new TextRun({
        text,
        font: BODY_FONT,
        size: 28,
        bold: true,
      }),
    ],
  });
}

function createBodyPara(text: string, opts?: { indent?: boolean; color?: string; bold?: boolean }): Paragraph {
  return new Paragraph({
    spacing: bodySpacing(),
    indent: opts?.indent !== false ? { left: BODY_INDENT } : undefined,
    children: [
      new TextRun({
        text,
        font: BODY_FONT,
        size: BODY_SIZE,
        color: opts?.color,
        bold: opts?.bold,
      }),
    ],
  });
}

function createBodyParaWithRuns(runs: { text: string; color?: string; bold?: boolean }[]): Paragraph {
  return new Paragraph({
    spacing: bodySpacing(),
    indent: { left: BODY_INDENT },
    children: runs.map(
      (r) =>
        new TextRun({
          text: r.text,
          font: BODY_FONT,
          size: BODY_SIZE,
          color: r.color,
          bold: r.bold,
        }),
    ),
  });
}

function parseDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  const match = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!match) return null;
  return { mime: match[1], base64: match[2] };
}

async function generateDocx(data: ReportData): Promise<Blob> {
  const { startMs, endMs } = data;
  const start = toDate(startMs);
  const end = toDate(endMs);
  end.setHours(23, 59, 59, 999);

  const weekTodos = data.todos.filter(
    (t) => t.createdAt >= start.getTime() && t.createdAt <= end.getTime(),
  );
  const completedTodos = weekTodos.filter((t) => t.completed);
  const totalCount = weekTodos.length;
  const completedCount = completedTodos.length;
  const pendingCount = totalCount - completedCount;
  const completionRate = totalCount === 0 ? 0 : ((completedCount / totalCount) * 100).toFixed(1);

  const children: Paragraph[] = [];

  // 标题
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { line: LINE_SPACING, after: 60 },
      children: [
        new TextRun({
          text: '工作周报',
          font: BODY_FONT,
          size: 44,
          bold: true,
        }),
      ],
    }),
  );

  // 周期
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { line: LINE_SPACING, after: 200 },
      children: [
        new TextRun({
          text: `${fmtDate(start)} — ${fmtDate(end)}`,
          font: BODY_FONT,
          size: 24,
          color: '666666',
        }),
      ],
    }),
  );

  // 分隔线
  children.push(
    new Paragraph({
      spacing: { line: LINE_SPACING, after: 200 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
      },
      children: [],
    }),
  );

  // 一、本周概览
  children.push(createHeading('一、本周概览'));

  const statItems = [
    `任务总数：${totalCount} 项`,
    `已完成：${completedCount} 项`,
    `未完成：${pendingCount} 项`,
    `完成率：${completionRate}%`,
  ];

  statItems.forEach((item) => {
    children.push(createBodyPara(item));
  });

  // 二、已完成任务
  children.push(createHeading('二、已完成任务'));
  if (completedTodos.length === 0) {
    children.push(createBodyPara('（无）', { color: '999999' }));
  } else {
    completedTodos.forEach((todo, i) => {
      const title = `${i + 1}. ${todo.title}`;
      const meta: string[] = [];
      if (todo.category) meta.push(todo.category);
      if (todo.priority) meta.push(`${PRIORITY_MAP[todo.priority]}优先级`);
      const metaStr = meta.length > 0 ? `  [${meta.join(' · ')}]` : '';

      children.push(
        new Paragraph({
          spacing: { line: LINE_SPACING, before: 120, after: 20 },
          children: [
            new TextRun({
              text: title,
              font: BODY_FONT,
              size: 22,
              bold: true,
            }),
            new TextRun({
              text: metaStr,
              font: BODY_FONT,
              size: BODY_SIZE,
              color: '888888',
            }),
          ],
        }),
      );

      if (todo.description) {
        children.push(
          createBodyParaWithRuns([
            { text: '工作内容：', color: '666666' },
            { text: todo.description },
          ]),
        );
      }

      if (todo.problem) {
        children.push(
          createBodyParaWithRuns([
            { text: '遇到的问题：', color: '666666' },
            { text: todo.problem },
          ]),
        );
      }

      if (todo.solution) {
        children.push(
          createBodyParaWithRuns([
            { text: '解决方案：', color: '666666' },
            { text: todo.solution },
          ]),
        );
      }

      if (todo.completionImages && todo.completionImages.length > 0) {
        todo.completionImages.forEach((img) => {
          const parsed = parseDataUrl(img.data);
          if (parsed) {
            children.push(
              new Paragraph({
                spacing: { line: LINE_SPACING, before: 120, after: 40 },
                alignment: AlignmentType.CENTER,
                children: [
                  new ImageRun({
                    data: parsed.base64,
                    transformation: { width: 400, height: 300 },
                    type: (parsed.mime === 'image/jpeg' ? 'jpg' : parsed.mime.replace('image/', '')) as 'jpg' | 'png' | 'gif' | 'bmp',
                  }),
                ],
              }),
            );
            if (img.caption) {
              children.push(
                new Paragraph({
                  spacing: { line: LINE_SPACING, after: 80 },
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: img.caption,
                      font: BODY_FONT,
                      size: 18,
                      color: '888888',
                    }),
                  ],
                }),
              );
            }
          }
        });
      }
    });
  }

  // 三、周计划
  if (data.weeklyPlanItems.length > 0) {
    children.push(createHeading('三、周计划'));
    const doneItems = data.weeklyPlanItems.filter((i) => i.done);
    const undoneItems = data.weeklyPlanItems.filter((i) => !i.done);

    if (doneItems.length > 0) {
      children.push(createBodyPara('已完成：', { color: '666666', indent: false }));
      doneItems.forEach((item, i) => {
        children.push(createBodyPara(`${i + 1}. ${item.content}`));
      });
    }

    if (undoneItems.length > 0) {
      children.push(createBodyPara('未完成：', { color: '666666', indent: false }));
      undoneItems.forEach((item, i) => {
        children.push(createBodyPara(`${i + 1}. ${item.content}`));
      });
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export function downloadWeeklyReport(
  todos: TodoItemData[],
  weeklyPlanItems: WeeklyPlanItem[],
  startMs: number,
  endMs: number,
): void {
  generateDocx({ todos, weeklyPlanItems, startMs, endMs }).then((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const start = toDate(startMs);
    const filename = `工作周报_${start.getFullYear()}_${String(start.getMonth() + 1).padStart(2, '0')}${String(start.getDate()).padStart(2, '0')}.docx`;
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}
