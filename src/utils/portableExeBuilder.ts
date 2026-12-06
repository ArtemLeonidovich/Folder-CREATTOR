import JSZip from 'jszip';
import {
  FOLDER_CREATOR_EXE_BASE64,
  FOLDER_CREATOR_EXE_SIZE,
} from '../assets/folderCreatorExeBase64';

export const CSHARP_PORTABLE_SOURCE = `using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text;
using System.Windows.Forms;

namespace FolderCreatorPortable
{
    public class MainForm : Form
    {
        private static readonly Color SteamShell = Color.FromArgb(23, 26, 33);
        private static readonly Color SteamCanvas = Color.FromArgb(27, 40, 56);
        private static readonly Color SteamPanel = Color.FromArgb(22, 32, 45);
        private static readonly Color SteamWell = Color.FromArgb(14, 20, 27);
        private static readonly Color SteamBorder = Color.FromArgb(42, 71, 94);
        private static readonly Color SteamCyan = Color.FromArgb(102, 192, 244);
        private static readonly Color SteamBlue = Color.FromArgb(26, 159, 255);
        private static readonly Color SteamGreen = Color.FromArgb(91, 163, 43);
        private static readonly Color SteamText = Color.FromArgb(243, 244, 246);
        private static readonly Color SteamMuted = Color.FromArgb(172, 178, 184);

        private TextBox txtInput;
        private ComboBox cmbDelimiter;
        private ComboBox cmbNumMode;
        private NumericUpDown numStart;
        private NumericUpDown numStep;
        private NumericUpDown numDigits;
        private TextBox txtWord;
        private ComboBox cmbPosition;
        private ComboBox cmbSeparator;

        private ComboBox cmbDrive;
        private TextBox txtSubPath;
        private DataGridView gridPreview;
        private Label lblStatus;
        private Button btnCreate;
        private Button btnOpenFolder;

        private bool suppressGridEvents = false;
        private Dictionary<int, string> manualOverrides = new Dictionary<int, string>();
        private List<string> extraRows = new List<string>();
        private string lastCreatedBasePath = "";

        public MainForm()
        {
            InitializeUi();
            LoadWindowsDrives();
            txtInput.Text = "Документи\\r\\nФото_зйомка\\r\\nВідео_оригінали\\r\\nМонтаж\\r\\nГрафіка\\r\\nФінальний_рендер";
            RebuildPreview();
        }

        private void InitializeUi()
        {
            this.Text = "FolderCreator Portable — Масове створення папок у Windows";
            this.Size = new Size(1160, 740);
            this.MinimumSize = new Size(940, 620);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = SteamCanvas;
            this.ForeColor = SteamText;
            this.Font = new Font("Segoe UI", 9.5f);

            // Top Steam Header
            Panel header = new Panel();
            header.Dock = DockStyle.Top;
            header.Height = 52;
            header.BackColor = SteamShell;
            header.Padding = new Padding(16, 0, 16, 0);

            Label lblBrand = new Label();
            lblBrand.Text = "FolderCreator";
            lblBrand.Font = new Font("Segoe UI", 12f, FontStyle.Bold);
            lblBrand.ForeColor = SteamText;
            lblBrand.AutoSize = true;
            lblBrand.Location = new Point(16, 14);

            Label lblSub = new Label();
            lblSub.Text = "Portable Windows Edition";
            lblSub.Font = new Font("Segoe UI", 9f);
            lblSub.ForeColor = SteamCyan;
            lblSub.AutoSize = true;
            lblSub.Location = new Point(172, 17);

            header.Controls.Add(lblBrand);
            header.Controls.Add(lblSub);

            // Main Split Container
            SplitContainer split = new SplitContainer();
            split.Dock = DockStyle.Fill;
            split.SplitterDistance = 430;
            split.SplitterWidth = 8;
            split.BackColor = SteamCanvas;
            split.Padding = new Padding(12);

            // LEFT PANEL
            Panel leftPanel = new Panel();
            leftPanel.Dock = DockStyle.Fill;
            leftPanel.BackColor = SteamPanel;
            leftPanel.Padding = new Padding(14);

            Label lblLeftTitle = new Label();
            lblLeftTitle.Text = "1. Вхідний список папок (стовпцем або через кому)";
            lblLeftTitle.Font = new Font("Segoe UI", 10f, FontStyle.Bold);
            lblLeftTitle.ForeColor = SteamText;
            lblLeftTitle.Location = new Point(14, 12);
            lblLeftTitle.AutoSize = true;

            cmbDelimiter = new ComboBox();
            cmbDelimiter.DropDownStyle = ComboBoxStyle.DropDownList;
            cmbDelimiter.BackColor = SteamWell;
            cmbDelimiter.ForeColor = SteamText;
            cmbDelimiter.Items.AddRange(new object[] { "Авто", "Список (по рядках)", "Через кому" });
            cmbDelimiter.SelectedIndex = 0;
            cmbDelimiter.Location = new Point(14, 40);
            cmbDelimiter.Width = 175;
            cmbDelimiter.SelectedIndexChanged += delegate { manualOverrides.Clear(); RebuildPreview(); };

            Button btnSampleComma = CreateSteamButton("Приклад через кому", SteamBorder, SteamText);
            btnSampleComma.Location = new Point(198, 39);
            btnSampleComma.Size = new Size(135, 26);
            btnSampleComma.Click += delegate {
                manualOverrides.Clear();
                txtInput.Text = "Бриф, Дослідження, Концепти, Дизайн, Брендбук, Експорт";
            };

            Button btnClear = CreateSteamButton("Очистити", SteamBorder, SteamMuted);
            btnClear.Location = new Point(338, 39);
            btnClear.Size = new Size(76, 26);
            btnClear.Click += delegate {
                manualOverrides.Clear();
                extraRows.Clear();
                txtInput.Text = "";
            };

            txtInput = new TextBox();
            txtInput.Multiline = true;
            txtInput.ScrollBars = ScrollBars.Vertical;
            txtInput.BackColor = SteamWell;
            txtInput.ForeColor = SteamText;
            txtInput.BorderStyle = BorderStyle.FixedSingle;
            txtInput.Font = new Font("Consolas", 10f);
            txtInput.Location = new Point(14, 74);
            txtInput.Size = new Size(400, 220);
            txtInput.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            txtInput.TextChanged += delegate { manualOverrides.Clear(); RebuildPreview(); };

            // Numbering Controls
            GroupBox grpNum = new GroupBox();
            grpNum.Text = "2. Нумерація та крок";
            grpNum.ForeColor = SteamCyan;
            grpNum.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            grpNum.Location = new Point(14, 306);
            grpNum.Size = new Size(400, 315);
            grpNum.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right | AnchorStyles.Bottom;

            Label lblMode = CreateLabel("Тип нумерації:", 12, 28);
            cmbNumMode = new ComboBox();
            cmbNumMode.DropDownStyle = ComboBoxStyle.DropDownList;
            cmbNumMode.BackColor = SteamWell;
            cmbNumMode.ForeColor = SteamText;
            cmbNumMode.Items.AddRange(new object[] {
                "Без нумерації",
                "Число з кроком",
                "Слово + число з кроком",
                "Перелік слів через кому",
                "Латинські літери (A, B, C...)",
                "Українські літери (А, Б, В...)"
            });
            cmbNumMode.SelectedIndex = 0;
            cmbNumMode.Location = new Point(12, 48);
            cmbNumMode.Width = 374;
            cmbNumMode.SelectedIndexChanged += delegate { RebuildPreview(); };

            Label lblStart = CreateLabel("Початок:", 12, 84);
            numStart = CreateNumeric(12, 104, 84, 0, 99999, 1);

            Label lblStep = CreateLabel("Крок:", 112, 84);
            numStep = CreateNumeric(112, 104, 84, 1, 10000, 1);

            Label lblDigits = CreateLabel("Цифр (01):", 212, 84);
            numDigits = CreateNumeric(212, 104, 80, 1, 5, 2);

            Label lblWord = CreateLabel("Слово або слова через кому:", 12, 142);
            txtWord = new TextBox();
            txtWord.BackColor = SteamWell;
            txtWord.ForeColor = SteamText;
            txtWord.BorderStyle = BorderStyle.FixedSingle;
            txtWord.Text = "Етап";
            txtWord.Location = new Point(12, 162);
            txtWord.Width = 374;
            txtWord.TextChanged += delegate { RebuildPreview(); };

            Label lblPos = CreateLabel("Позиція:", 12, 198);
            cmbPosition = new ComboBox();
            cmbPosition.DropDownStyle = ComboBoxStyle.DropDownList;
            cmbPosition.BackColor = SteamWell;
            cmbPosition.ForeColor = SteamText;
            cmbPosition.Items.AddRange(new object[] { "На початку (Префікс)", "В кінці (Суфікс)" });
            cmbPosition.SelectedIndex = 0;
            cmbPosition.Location = new Point(12, 218);
            cmbPosition.Width = 180;
            cmbPosition.SelectedIndexChanged += delegate { RebuildPreview(); };

            Label lblSep = CreateLabel("Розділювач:", 206, 198);
            cmbSeparator = new ComboBox();
            cmbSeparator.DropDownStyle = ComboBoxStyle.DropDownList;
            cmbSeparator.BackColor = SteamWell;
            cmbSeparator.ForeColor = SteamText;
            cmbSeparator.Items.AddRange(new object[] { "_", "-", " ", ". " });
            cmbSeparator.SelectedIndex = 0;
            cmbSeparator.Location = new Point(206, 218);
            cmbSeparator.Width = 180;
            cmbSeparator.SelectedIndexChanged += delegate { RebuildPreview(); };

            grpNum.Controls.AddRange(new Control[] {
                lblMode, cmbNumMode,
                lblStart, numStart,
                lblStep, numStep,
                lblDigits, numDigits,
                lblWord, txtWord,
                lblPos, cmbPosition,
                lblSep, cmbSeparator
            });

            leftPanel.Controls.AddRange(new Control[] {
                lblLeftTitle, cmbDelimiter, btnSampleComma, btnClear, txtInput, grpNum
            });
            split.Panel1.Controls.Add(leftPanel);

            // RIGHT PANEL
            Panel rightPanel = new Panel();
            rightPanel.Dock = DockStyle.Fill;
            rightPanel.BackColor = SteamPanel;
            rightPanel.Padding = new Padding(14);

            Label lblRightTitle = new Label();
            lblRightTitle.Text = "3. Вибір диска Windows та попередній перегляд";
            lblRightTitle.Font = new Font("Segoe UI", 10f, FontStyle.Bold);
            lblRightTitle.ForeColor = SteamText;
            lblRightTitle.Location = new Point(14, 12);
            lblRightTitle.AutoSize = true;

            Label lblDrive = CreateLabel("Диск:", 14, 42);
            cmbDrive = new ComboBox();
            cmbDrive.DropDownStyle = ComboBoxStyle.DropDownList;
            cmbDrive.BackColor = SteamWell;
            cmbDrive.ForeColor = SteamCyan;
            cmbDrive.Font = new Font("Consolas", 10f, FontStyle.Bold);
            cmbDrive.Location = new Point(14, 62);
            cmbDrive.Width = 110;
            cmbDrive.SelectedIndexChanged += delegate { UpdatePreviewPathsOnly(); };

            Label lblPath = CreateLabel("Тека на диску (шлях):", 136, 42);
            txtSubPath = new TextBox();
            txtSubPath.BackColor = SteamWell;
            txtSubPath.ForeColor = SteamText;
            txtSubPath.BorderStyle = BorderStyle.FixedSingle;
            txtSubPath.Font = new Font("Consolas", 10f);
            txtSubPath.Text = "Projects\\\\2026";
            txtSubPath.Location = new Point(136, 62);
            txtSubPath.Width = 390;
            txtSubPath.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            txtSubPath.TextChanged += delegate { UpdatePreviewPathsOnly(); };

            Button btnBrowse = CreateSteamButton("Огляд...", SteamBorder, SteamCyan);
            btnBrowse.Location = new Point(536, 61);
            btnBrowse.Size = new Size(100, 26);
            btnBrowse.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnBrowse.Click += BtnBrowse_Click;

            Button btnAddRow = CreateSteamButton("+ Додати папку", SteamBorder, SteamCyan);
            btnAddRow.Location = new Point(14, 98);
            btnAddRow.Size = new Size(124, 26);
            btnAddRow.Click += delegate {
                extraRows.Add("Нова_папка_" + (extraRows.Count + 1).ToString("D2"));
                RebuildPreview();
            };

            Button btnResetEdits = CreateSteamButton("Скинути правки", SteamBorder, SteamMuted);
            btnResetEdits.Location = new Point(146, 98);
            btnResetEdits.Size = new Size(124, 26);
            btnResetEdits.Click += delegate {
                manualOverrides.Clear();
                extraRows.Clear();
                RebuildPreview();
            };

            gridPreview = new DataGridView();
            gridPreview.Location = new Point(14, 134);
            gridPreview.Size = new Size(622, 420);
            gridPreview.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
            gridPreview.BackgroundColor = SteamWell;
            gridPreview.GridColor = SteamBorder;
            gridPreview.BorderStyle = BorderStyle.FixedSingle;
            gridPreview.AllowUserToAddRows = false;
            gridPreview.RowHeadersVisible = false;
            gridPreview.SelectionMode = DataGridViewSelectionMode.FullRowSelect;
            gridPreview.EnableHeadersVisualStyles = false;
            gridPreview.ColumnHeadersDefaultCellStyle.BackColor = SteamShell;
            gridPreview.ColumnHeadersDefaultCellStyle.ForeColor = SteamCyan;
            gridPreview.ColumnHeadersDefaultCellStyle.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            gridPreview.DefaultCellStyle.BackColor = SteamWell;
            gridPreview.DefaultCellStyle.ForeColor = SteamText;
            gridPreview.DefaultCellStyle.SelectionBackColor = Color.FromArgb(42, 71, 94);
            gridPreview.DefaultCellStyle.SelectionForeColor = Color.White;
            gridPreview.DefaultCellStyle.Font = new Font("Consolas", 9.5f);

            DataGridViewTextBoxColumn colIdx = new DataGridViewTextBoxColumn();
            colIdx.HeaderText = "#";
            colIdx.Width = 44;
            colIdx.ReadOnly = true;

            DataGridViewTextBoxColumn colName = new DataGridViewTextBoxColumn();
            colName.HeaderText = "Назва папки (можна редагувати)";
            colName.Width = 240;

            DataGridViewTextBoxColumn colFull = new DataGridViewTextBoxColumn();
            colFull.HeaderText = "Повний шлях на диску";
            colFull.AutoSizeMode = DataGridViewAutoSizeColumnMode.Fill;
            colFull.ReadOnly = true;

            gridPreview.Columns.AddRange(new DataGridViewColumn[] { colIdx, colName, colFull });
            gridPreview.CellValueChanged += GridPreview_CellValueChanged;

            // Bottom Action Bar
            Panel bottomBar = new Panel();
            bottomBar.Dock = DockStyle.Bottom;
            bottomBar.Height = 64;
            bottomBar.BackColor = SteamShell;
            bottomBar.Padding = new Padding(14, 12, 14, 12);

            lblStatus = new Label();
            lblStatus.Text = "Готово до створення";
            lblStatus.ForeColor = SteamMuted;
            lblStatus.Location = new Point(14, 22);
            lblStatus.Size = new Size(340, 22);
            lblStatus.Anchor = AnchorStyles.Left | AnchorStyles.Right;

            btnOpenFolder = CreateSteamButton("Відкрити теку", SteamBorder, SteamCyan);
            btnOpenFolder.Size = new Size(124, 38);
            btnOpenFolder.Location = new Point(364, 13);
            btnOpenFolder.Anchor = AnchorStyles.Right;
            btnOpenFolder.Enabled = false;
            btnOpenFolder.Click += delegate {
                if (!string.IsNullOrEmpty(lastCreatedBasePath) && Directory.Exists(lastCreatedBasePath))
                {
                    Process.Start("explorer.exe", lastCreatedBasePath);
                }
            };

            btnCreate = CreateSteamButton("Створити", SteamGreen, Color.White);
            btnCreate.Font = new Font("Segoe UI", 10.5f, FontStyle.Bold);
            btnCreate.Size = new Size(146, 38);
            btnCreate.Location = new Point(496, 13);
            btnCreate.Anchor = AnchorStyles.Right;
            btnCreate.Click += BtnCreate_Click;

            bottomBar.Controls.AddRange(new Control[] { lblStatus, btnOpenFolder, btnCreate });

            rightPanel.Controls.AddRange(new Control[] {
                lblRightTitle, lblDrive, lblPath, cmbDrive, txtSubPath, btnBrowse, btnAddRow, btnResetEdits, gridPreview, bottomBar
            });
            split.Panel2.Controls.Add(rightPanel);

            this.Controls.Add(split);
            this.Controls.Add(header);
        }

        private Label CreateLabel(string text, int x, int y)
        {
            Label l = new Label();
            l.Text = text;
            l.ForeColor = SteamMuted;
            l.Font = new Font("Segoe UI", 8.5f);
            l.Location = new Point(x, y);
            l.AutoSize = true;
            return l;
        }

        private NumericUpDown CreateNumeric(int x, int y, int width, int min, int max, int val)
        {
            NumericUpDown n = new NumericUpDown();
            n.Location = new Point(x, y);
            n.Width = width;
            n.Minimum = min;
            n.Maximum = max;
            n.Value = val;
            n.BackColor = SteamWell;
            n.ForeColor = SteamText;
            n.BorderStyle = BorderStyle.FixedSingle;
            n.ValueChanged += delegate { RebuildPreview(); };
            return n;
        }

        private Button CreateSteamButton(string text, Color bg, Color fg)
        {
            Button b = new Button();
            b.Text = text;
            b.BackColor = bg;
            b.ForeColor = fg;
            b.FlatStyle = FlatStyle.Flat;
            b.FlatAppearance.BorderSize = 0;
            b.Cursor = Cursors.Hand;
            return b;
        }

        private void LoadWindowsDrives()
        {
            cmbDrive.Items.Clear();
            DriveInfo[] drives = DriveInfo.GetDrives();
            foreach (DriveInfo d in drives)
            {
                cmbDrive.Items.Add(d.Name);
            }
            if (cmbDrive.Items.Count > 0)
            {
                int idx = cmbDrive.Items.IndexOf("D:\\\\");
                cmbDrive.SelectedIndex = idx >= 0 ? idx : 0;
            }
        }

        private void BtnBrowse_Click(object sender, EventArgs e)
        {
            using (FolderBrowserDialog dlg = new FolderBrowserDialog())
            {
                dlg.Description = "Оберіть папку на диску Windows, у якій буде створено масив папок:";
                if (dlg.ShowDialog() == DialogResult.OK && !string.IsNullOrEmpty(dlg.SelectedPath))
                {
                    string root = Path.GetPathRoot(dlg.SelectedPath);
                    int idx = cmbDrive.Items.IndexOf(root);
                    if (idx >= 0) cmbDrive.SelectedIndex = idx;
                    string rel = dlg.SelectedPath.Substring(root.Length).Trim('\\\\');
                    txtSubPath.Text = rel;
                }
            }
        }

        private List<string> ParseInput()
        {
            string raw = (txtInput.Text ?? "").Trim();
            if (raw.Length == 0) return new List<string>();

            bool useComma = false;
            if (cmbDelimiter.SelectedIndex == 2) useComma = true;
            else if (cmbDelimiter.SelectedIndex == 0)
            {
                string[] lines = raw.Split(new[] { "\\r\\n", "\\n" }, StringSplitOptions.RemoveEmptyEntries);
                if (raw.Contains(",") && (lines.Length <= 2 || lines.All(delegate(string l) { return l.Contains(","); })))
                {
                    useComma = true;
                }
            }

            string[] parts = useComma
                ? raw.Split(new[] { ',', '\\n', '\\r' }, StringSplitOptions.RemoveEmptyEntries)
                : raw.Split(new[] { "\\r\\n", "\\n" }, StringSplitOptions.RemoveEmptyEntries);

            List<string> result = new List<string>();
            foreach (string p in parts)
            {
                string clean = p.Trim().Trim('"', '\\'');
                if (clean.Length > 0) result.Add(clean);
            }
            return result;
        }

        private string FormatToken(int index)
        {
            int mode = cmbNumMode.SelectedIndex;
            if (mode == 0) return "";

            int start = (int)numStart.Value;
            int step = Math.Max(1, (int)numStep.Value);
            int digits = Math.Max(1, (int)numDigits.Value);
            int numVal = start + index * step;
            string numStr = numVal.ToString("D" + digits);

            if (mode == 1) return numStr;

            if (mode == 2)
            {
                string w = (txtWord.Text ?? "").Trim();
                if (w.Length == 0) w = "Етап";
                return w + " " + numStr;
            }

            if (mode == 3)
            {
                string[] words = (txtWord.Text ?? "").Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
                    .Select(delegate(string s) { return s.Trim(); })
                    .Where(delegate(string s) { return s.Length > 0; })
                    .ToArray();
                if (words.Length == 0) return numStr;
                int stepped = index * step;
                string chosen = words[stepped % words.Length];
                int cycle = stepped / words.Length;
                return cycle > 0 ? chosen + " " + (cycle + 1) : chosen;
            }

            string alphabet = mode == 4
                ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
                : "АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ";

            int n = index * step;
            StringBuilder sb = new StringBuilder();
            do
            {
                sb.Insert(0, alphabet[n % alphabet.Length]);
                n = (n / alphabet.Length) - 1;
            } while (n >= 0);
            return sb.ToString();
        }

        private string GetBasePath()
        {
            string drv = cmbDrive.SelectedItem != null ? cmbDrive.SelectedItem.ToString() : "C:\\\\";
            string sub = (txtSubPath.Text ?? "").Trim().Trim('\\\\', '/');
            return sub.Length > 0 ? Path.Combine(drv, sub) : drv;
        }

        private string SanitizeRelative(string name)
        {
            char[] invalid = Path.GetInvalidFileNameChars();
            string[] segs = name.Split(new[] { '/', '\\\\' }, StringSplitOptions.RemoveEmptyEntries);
            List<string> cleanSegs = new List<string>();
            foreach (string s in segs)
            {
                string cleaned = new string(s.Where(delegate(char c) { return !invalid.Contains(c); }).ToArray()).Trim().TrimEnd('.');
                if (cleaned.Length > 0) cleanSegs.Add(cleaned);
            }
            return cleanSegs.Count > 0 ? string.Join("\\\\", cleanSegs.ToArray()) : "Нова_папка";
        }

        private void RebuildPreview()
        {
            suppressGridEvents = true;
            gridPreview.Rows.Clear();

            List<string> parsed = ParseInput();
            string basePath = GetBasePath();
            string sep = cmbSeparator.SelectedItem != null ? cmbSeparator.SelectedItem.ToString() : "_";
            bool isPrefix = cmbPosition.SelectedIndex == 0;

            for (int i = 0; i < parsed.Count; i++)
            {
                string token = FormatToken(i);
                string autoName = string.IsNullOrEmpty(token)
                    ? parsed[i]
                    : (isPrefix ? token + sep + parsed[i] : parsed[i] + sep + token);

                string finalName = manualOverrides.ContainsKey(i) ? manualOverrides[i] : autoName;
                string fullPath = Path.Combine(basePath, SanitizeRelative(finalName));
                gridPreview.Rows.Add((i + 1).ToString("D2"), finalName, fullPath);
            }

            for (int j = 0; j < extraRows.Count; j++)
            {
                int rowNum = parsed.Count + j + 1;
                string fullPath = Path.Combine(basePath, SanitizeRelative(extraRows[j]));
                gridPreview.Rows.Add(rowNum.ToString("D2"), extraRows[j], fullPath);
            }

            btnCreate.Text = string.Format("Створити ({0})", gridPreview.Rows.Count);
            lblStatus.Text = string.Format("Готово до створення: {0} папок", gridPreview.Rows.Count);
            suppressGridEvents = false;
        }

        private void UpdatePreviewPathsOnly()
        {
            suppressGridEvents = true;
            string basePath = GetBasePath();
            for (int i = 0; i < gridPreview.Rows.Count; i++)
            {
                object val = gridPreview.Rows[i].Cells[1].Value;
                string name = val != null ? val.ToString() : "Нова_папка";
                gridPreview.Rows[i].Cells[2].Value = Path.Combine(basePath, SanitizeRelative(name));
            }
            suppressGridEvents = false;
        }

        private void GridPreview_CellValueChanged(object sender, DataGridViewCellEventArgs e)
        {
            if (suppressGridEvents || e.RowIndex < 0 || e.ColumnIndex != 1) return;
            object val = gridPreview.Rows[e.RowIndex].Cells[1].Value;
            string edited = val != null ? val.ToString() : "";

            List<string> parsed = ParseInput();
            if (e.RowIndex < parsed.Count)
            {
                manualOverrides[e.RowIndex] = edited;
            }
            else
            {
                int extraIdx = e.RowIndex - parsed.Count;
                if (extraIdx >= 0 && extraIdx < extraRows.Count) extraRows[extraIdx] = edited;
            }

            suppressGridEvents = true;
            gridPreview.Rows[e.RowIndex].Cells[2].Value = Path.Combine(GetBasePath(), SanitizeRelative(edited));
            suppressGridEvents = false;
        }

        private void BtnCreate_Click(object sender, EventArgs e)
        {
            if (gridPreview.Rows.Count == 0)
            {
                MessageBox.Show("Додайте хоча б одну папку до списку.", "FolderCreator", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            string basePath = GetBasePath();
            int created = 0;
            try
            {
                Directory.CreateDirectory(basePath);
                for (int i = 0; i < gridPreview.Rows.Count; i++)
                {
                    object val = gridPreview.Rows[i].Cells[1].Value;
                    string rel = SanitizeRelative(val != null ? val.ToString() : "");
                    string target = Path.Combine(basePath, rel);
                    Directory.CreateDirectory(target);
                    created++;
                }

                lastCreatedBasePath = basePath;
                btnOpenFolder.Enabled = true;
                lblStatus.ForeColor = Color.FromArgb(140, 220, 95);
                lblStatus.Text = string.Format("Створено {0} папок у {1}", created, basePath);
                MessageBox.Show(
                    string.Format("Успішно створено {0} папок у:\\r\\n{1}", created, basePath),
                    "Готово",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            }
            catch (Exception ex)
            {
                lblStatus.ForeColor = Color.OrangeRed;
                lblStatus.Text = "Помилка створення папок";
                MessageBox.Show("Помилка: " + ex.Message, "Помилка", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
`;

export const BUILD_PORTABLE_BAT = `@echo off
chcp 65001 > nul
title Збірка FolderCreator.exe (Portable)

echo Пошук вбудованого компілятора Windows .NET Framework (csc.exe)...

set "CSC_PATH="
if exist "%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe" (
    set "CSC_PATH=%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"
) else if exist "%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe" (
    set "CSC_PATH=%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"
)

if "%CSC_PATH%"=="" (
    echo [ПОМИЛКА] Не знайдено csc.exe (.NET Framework 4.x).
    pause
    exit /b 1
)

echo Компіляція FolderCreator.exe...
"%CSC_PATH%" /nologo /utf8output /target:winexe /optimize+ /out:FolderCreator.exe /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll FolderCreator.cs

if errorlevel 1 (
    echo [ПОМИЛКА] Не вдалося зібрати FolderCreator.exe.
    pause
    exit /b 1
)

echo.
echo [УСПІХ] Файл FolderCreator.exe створено!
echo Ви можете копіювати FolderCreator.exe на флешку чи будь-який ПК з Windows.
echo.
start "" "FolderCreator.exe"
pause
`;

export const PORTABLE_README_UA = `FolderCreator Portable (.EXE) — Інструкція запуску
=====================================================

1. Розпакуйте цей ZIP-архів у будь-яку теку на вашому комп'ютері з Windows 10 або Windows 11.
2. Запустіть файл "Build_Portable_EXE.bat" подвійним кліком.
   - Скрипт використовує вбудований системний компілятор Windows (.NET Framework csc.exe).
   - Жодних сторонніх програм (Python, Node.js, Visual Studio) встановлювати НЕ потрібно.
3. За 1 секунду поруч з'явиться автономний файл "FolderCreator.exe" (~45 КБ) і одразу запуститься.
4. Отриманий "FolderCreator.exe" повністю portable: його можна переносити на флешку або запускати без встановлення.
`;

let cachedExeBytes: Uint8Array<ArrayBuffer> | null = null;

export function getVerifiedExeBytes(): Uint8Array<ArrayBuffer> {
  if (cachedExeBytes) return cachedExeBytes;
  const binary = atob(FOLDER_CREATOR_EXE_BASE64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  if (
    bytes.length !== FOLDER_CREATOR_EXE_SIZE ||
    bytes[0] !== 0x4d ||
    bytes[1] !== 0x5a
  ) {
    throw new Error('Пошкоджено внутрішній образ FolderCreator.exe');
  }
  cachedExeBytes = bytes;
  return bytes;
}

export function downloadDirectPortableExe(): void {
  const bytes = getVerifiedExeBytes();
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'FolderCreator.exe';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadPortableExeZip(): Promise<void> {
  const bytes = getVerifiedExeBytes();
  const zip = new JSZip();
  zip.file('FolderCreator.exe', bytes, { binary: true });
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'FolderCreator_Portable_Win64.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadPortableExeBundle(): Promise<void> {
  const zip = new JSZip();
  // UTF-8 BOM for FolderCreator.cs so Windows csc.exe reads Ukrainian literals accurately
  zip.file('FolderCreator.cs', `\uFEFF${CSHARP_PORTABLE_SOURCE}`);
  zip.file('Build_Portable_EXE.bat', BUILD_PORTABLE_BAT.replace(/\n/g, '\r\n'));
  zip.file('README_UA.txt', `\uFEFF${PORTABLE_README_UA.replace(/\n/g, '\r\n')}`);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'FolderCreator_Portable_EXE_Builder.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
