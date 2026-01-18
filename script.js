const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileList = document.getElementById('file-list');
const mergeBtn = document.getElementById('merge-btn');
const clearBtn = document.getElementById('clear-btn');

let pdfFiles = []; // { id: string, file: File, name: string }

// SortableJS Init
new Sortable(fileList, {
    animation: 150,
    ghostClass: 'sortable-ghost',
    onEnd: () => {
        updateFilesOrder();
    }
});

// Drag & Drop Handling
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
});

dropZone.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    fileInput.value = ''; // Reset to allow same file selection
});

function handleFiles(files) {
    for (const file of files) {
        if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
            addFile(file);
        } else {
            alert(`"${file.name}" はPDFではないためスキップされました。`);
        }
    }
    updateUI();
}

function addFile(file) {
    const id = Math.random().toString(36).substr(2, 9);
    pdfFiles.push({ id, file, name: file.name });
    renderFile(id, file.name);
}

function renderFile(id, name) {
    const el = document.createElement('div');
    el.className = 'file-item';
    el.dataset.id = id;
    el.innerHTML = `
        <span class="drag-handle">☰</span>
        <span class="file-name">${name}</span>
        <button class="remove-btn" onclick="removeFile('${id}')">×</button>
    `;
    fileList.appendChild(el);
}

window.removeFile = (id) => {
    const el = document.querySelector(`.file-item[data-id="${id}"]`);
    if (el) el.remove();
    pdfFiles = pdfFiles.filter(f => f.id !== id);
    updateUI();
};

function updateFilesOrder() {
    const newOrder = [];
    const items = fileList.querySelectorAll('.file-item');
    items.forEach(item => {
        const id = item.dataset.id;
        const fileObj = pdfFiles.find(f => f.id === id);
        if (fileObj) newOrder.push(fileObj);
    });
    pdfFiles = newOrder;
}

function updateUI() {
    const hasFiles = pdfFiles.length > 0;
    mergeBtn.disabled = !hasFiles;
    clearBtn.disabled = !hasFiles;
}

clearBtn.addEventListener('click', () => {
    pdfFiles = [];
    fileList.innerHTML = '';
    updateUI();
});

// Merge Logic
mergeBtn.addEventListener('click', async () => {
    if (pdfFiles.length === 0) return;

    mergeBtn.disabled = true;
    mergeBtn.innerText = '結合中...';

    try {
        const { PDFDocument } = PDFLib;
        const mergedPdf = await PDFDocument.create();

        for (const fileObj of pdfFiles) {
            const arrayBuffer = await fileObj.file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
            copiedPages.forEach((page) => mergedPdf.addPage(page));
        }

        const pdfBytes = await mergedPdf.save();
        download(pdfBytes, "merged_files.pdf", "application/pdf");

    } catch (error) {
        console.error(error);
        alert('結合中にエラーが発生しました。\n' + error.message);
    } finally {
        mergeBtn.disabled = false;
        mergeBtn.innerText = 'PDFを結合してダウンロード ⇩';
    }
});
