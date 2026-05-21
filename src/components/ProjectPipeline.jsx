import { useState, useEffect } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const PIPELINE_STAGES = [
    {
        id: 'stage1',
        title: '1. Literature Review & Ideation',
        description: 'Surveying the landscape and finding the gap.',
        tools: ['Google Scholar', 'Connected Papers', 'Zotero', 'Notion'],
        defaultTasks: [
            { id: 't1_1', text: 'Khảo sát các bài báo gần đây (3-5 năm) trên các hội nghị hàng đầu' },
            { id: 't1_2', text: 'Xác định SOTA và baseline methods hiện hành' },
            { id: 't1_3', text: 'Tìm ra "Gap" (khoảng trống nghiên cứu) của phương pháp hiện tại' },
            { id: 't1_4', text: 'Đề xuất ý tưởng (novelty) để giải quyết gap' },
        ]
    },
    {
        id: 'stage2',
        title: '2. Problem Formulation & Hypothesis',
        description: 'Defining the problem mathematically and setting hypotheses.',
        tools: ['LaTeX / Overleaf', 'Mathpix', 'Excalidraw'],
        defaultTasks: [
            { id: 't2_1', text: 'Định nghĩa bài toán một cách toán học/logic (Input, Output)' },
            { id: 't2_2', text: 'Đặt ra các câu hỏi nghiên cứu cụ thể (RQs)' },
            { id: 't2_3', text: 'Phát biểu giả thuyết (Hypotheses)' },
        ]
    },
    {
        id: 'stage3',
        title: '3. Methodology & System Design',
        description: 'Designing the architecture and evaluation plan.',
        tools: ['Draw.io', 'Lucidchart', 'Dataset Search'],
        defaultTasks: [
            { id: 't3_1', text: 'Thiết kế kiến trúc hệ thống, mạng neural chi tiết' },
            { id: 't3_2', text: 'Quyết định sử dụng Dataset nào cho training và evaluation' },
            { id: 't3_3', text: 'Xác định các Evaluation Metrics (Accuracy, mAP, Latency)' },
            { id: 't3_4', text: 'Vẽ System Architecture Diagram' },
        ]
    },
    {
        id: 'stage4',
        title: '4. Implementation / Prototyping',
        description: 'Coding the methods and baselines.',
        tools: ['PyTorch / TensorFlow', 'VS Code', 'GitHub'],
        defaultTasks: [
            { id: 't4_1', text: 'Thiết lập môi trường dev (Docker, requirements.txt)' },
            { id: 't4_2', text: 'Code lại các Base/SOTA methods chuẩn bị so sánh' },
            { id: 't4_3', text: 'Triển khai ý tưởng đề xuất (Proposed Method)' },
            { id: 't4_4', text: 'Viết Unit Tests cho dataloader và core modules' },
        ]
    },
    {
        id: 'stage5',
        title: '5. Evaluation & Experiments',
        description: 'Running experiments and ablation studies.',
        tools: ['Weights & Biases', 'Jupyter', 'Cloud GPUs'],
        defaultTasks: [
            { id: 't5_1', text: 'Hyperparameter Tuning' },
            { id: 't5_2', text: 'Chạy thực nghiệm Quantitative (so sánh với baselines)' },
            { id: 't5_3', text: 'Chạy thực nghiệm Qualitative (visualize failure cases)' },
            { id: 't5_4', text: 'Ablation studies (minh chứng hiệu quả từng module)' },
        ]
    },
    {
        id: 'stage6',
        title: '6. Results Analysis',
        description: 'Analyzing numbers and proving hypotheses.',
        tools: ['Pandas', 'Matplotlib', 'Excel'],
        defaultTasks: [
            { id: 't6_1', text: 'Tổng hợp log, vẽ biểu đồ (Line charts, Bar charts, T-SNE)' },
            { id: 't6_2', text: 'Đánh giá xem giả thuyết đặt ra ban đầu có đúng không' },
            { id: 't6_3', text: 'Phân tích sâu vào Failure Cases' },
        ]
    },
    {
        id: 'stage7',
        title: '7. Writing & Dissemination',
        description: 'Drafting the paper.',
        tools: ['Overleaf', 'Grammarly', 'Illustrator'],
        defaultTasks: [
            { id: 't7_1', text: 'Lên Outline bài báo, phân công writer' },
            { id: 't7_2', text: 'Viết Draft (Abstract, Intro, Method, Experiments)' },
            { id: 't7_3', text: 'Review và chỉnh sửa chéo với advisor' },
            { id: 't7_4', text: 'Format paper theo chuẩn template hội nghị' },
        ]
    },
    {
        id: 'stage8',
        title: '8. Submission & Rebuttal',
        description: 'Submitting and defending the paper.',
        tools: ['OpenReview', 'CMT', 'Overleaf'],
        defaultTasks: [
            { id: 't8_1', text: 'Nộp bài báo lên hệ thống CMT/OpenReview' },
            { id: 't8_2', text: 'Đọc reviews và thảo luận phương án trả lời' },
            { id: 't8_3', text: 'Chạy thêm thực nghiệm bổ sung (nếu cần)' },
            { id: 't8_4', text: 'Viết Rebuttal/Author Feedback gửi lại reviewers' },
        ]
    },
    {
        id: 'stage9',
        title: '9. Camera-Ready & Presentation',
        description: 'Finalizing for publication.',
        tools: ['PowerPoint', 'Keynote', 'Figma'],
        defaultTasks: [
            { id: 't9_1', text: 'Chỉnh sửa bài báo theo comment để nộp bản Final' },
            { id: 't9_2', text: 'Thiết kế Poster/Slides trình bày' },
            { id: 't9_3', text: 'Luyện tập thuyết trình (Rehearsal)' },
        ]
    },
];

function SortableTaskItem({ task, stageId, onToggle, onDelete }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 2 : 1,
        marginBottom: '0.5rem'
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes}>
            <div style={{
                display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
                padding: '0.75rem', background: task.done ? 'hsl(var(--color-bg-main))' : 'hsl(var(--color-bg-card))',
                border: '1px solid', borderColor: task.done ? 'hsl(var(--color-border))' : 'hsl(var(--color-border))',
                borderRadius: 'var(--radius-md)', transition: 'all 0.2s',
                opacity: task.done ? 0.7 : 1,
                boxShadow: isDragging ? 'var(--shadow-md)' : 'none'
            }}>
                <div {...listeners} style={{ cursor: 'grab', color: 'hsl(var(--color-text-secondary))', display: 'flex', alignItems: 'center', height: '1.5rem' }}>
                    ⋮⋮
                </div>
                <input
                    type="checkbox"
                    style={{ marginTop: '0.25rem', width: '1.2rem', height: '1.2rem', accentColor: 'hsl(var(--color-accent))', cursor: 'pointer' }}
                    checked={task.done}
                    onPointerDown={e => e.stopPropagation()}
                    onChange={() => onToggle(stageId, task.id)}
                />
                <span style={{ flex: 1, fontSize: '0.95rem', color: 'hsl(var(--color-text-primary))', textDecoration: task.done ? 'line-through' : 'none' }}>
                    {task.text}
                </span>
                <button
                    onPointerDown={e => e.stopPropagation()}
                    onClick={() => onDelete(stageId, task.id)}
                    style={{ border: 'none', background: 'none', color: 'hsl(0, 84%, 60%)', opacity: 0.5, cursor: 'pointer', fontSize: '1.2rem' }}
                    title="Delete Task"
                >×</button>
            </div>
        </div>
    );
}

export function ProjectPipeline({ project, onUpdateProjectMeta }) {
    const [pipelineState, setPipelineState] = useState(project.pipeline || {});
    const [openStage, setOpenStage] = useState('stage1');
    const [frameworks, setFrameworks] = useState([]);
    const [showFrameworkModal, setShowFrameworkModal] = useState(false);
    const [frameworkName, setFrameworkName] = useState('');

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    // Fetch frameworks on load
    useEffect(() => {
        const loadFrameworks = async () => {
            try {
                const res = await fetch('/api/storage/research_frameworks');
                if (res.ok) {
                    const data = await res.json();
                    setFrameworks(data.value || []);
                }
            } catch (e) { console.error("Could not load frameworks", e); }
        };
        loadFrameworks();
    }, []);

    // Initialize missing stages on mount
    useEffect(() => {
        let updated = false;
        const newState = { ...pipelineState };
        PIPELINE_STAGES.forEach(stage => {
            if (!newState[stage.id]) {
                newState[stage.id] = {
                    status: 'pending',
                    tools: [...stage.tools],
                    tasks: stage.defaultTasks.map(t => ({ ...t, done: false }))
                };
                updated = true;
            } else {
                let needsUpdate = false;
                if (!newState[stage.id].tools) {
                    newState[stage.id].tools = [...stage.tools];
                    needsUpdate = true;
                }
                if (!newState[stage.id].tasks) {
                    newState[stage.id].tasks = stage.defaultTasks.map(t => ({ ...t, done: false }));
                    needsUpdate = true;
                }
                if (needsUpdate) updated = true;
            }
        });
        if (updated) {
            setPipelineState(newState);
            // Don't auto-save to backend immediately to avoid spam, user will save on interaction
        }
    }, [project.id]);

    const savePipeline = (newState) => {
        setPipelineState(newState);
        onUpdateProjectMeta(project.id, { pipeline: newState });
    };

    const handleDragEnd = (event, stageId) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const stageData = pipelineState[stageId];
            const tasks = stageData.tasks || [];
            const oldIndex = tasks.findIndex(t => t.id === active.id);
            const newIndex = tasks.findIndex(t => t.id === over.id);
            const newTasks = arrayMove(tasks, oldIndex, newIndex);

            savePipeline({
                ...pipelineState,
                [stageId]: { ...stageData, tasks: newTasks }
            });
        }
    };

    const toggleTask = (stageId, taskId) => {
        const stageData = pipelineState[stageId];
        const tasks = stageData.tasks || [];
        const newTasks = tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t);

        const completedCount = newTasks.filter(t => t.done).length;
        let newStatus = 'pending';
        if (completedCount === newTasks.length && newTasks.length > 0) newStatus = 'completed';
        else if (completedCount > 0) newStatus = 'in-progress';

        savePipeline({ ...pipelineState, [stageId]: { ...stageData, tasks: newTasks, status: newStatus } });
    };

    const addTask = (stageId, text) => {
        const stageData = pipelineState[stageId];
        const tasks = stageData.tasks || [];
        const newTasks = [...tasks, { id: crypto.randomUUID(), text, done: false }];
        let newStatus = stageData.status === 'completed' ? 'in-progress' : stageData.status;
        savePipeline({ ...pipelineState, [stageId]: { ...stageData, tasks: newTasks, status: newStatus } });
    };

    const deleteTask = (stageId, taskId) => {
        const stageData = pipelineState[stageId];
        const tasks = stageData.tasks || [];
        const newTasks = tasks.filter(t => t.id !== taskId);

        const completedCount = newTasks.filter(t => t.done).length;
        let newStatus = 'pending';
        if (completedCount === newTasks.length && newTasks.length > 0) newStatus = 'completed';
        else if (completedCount > 0) newStatus = 'in-progress';

        savePipeline({ ...pipelineState, [stageId]: { ...stageData, tasks: newTasks, status: newStatus } });
    };

    const addTool = (stageId, text) => {
        const stageData = pipelineState[stageId];
        if (!stageData.tools.includes(text)) {
            const newTools = [...stageData.tools, text];
            savePipeline({ ...pipelineState, [stageId]: { ...stageData, tools: newTools } });
        }
    };

    const removeTool = (stageId, toolName) => {
        const stageData = pipelineState[stageId];
        const newTools = stageData.tools.filter(t => t !== toolName);
        savePipeline({ ...pipelineState, [stageId]: { ...stageData, tools: newTools } });
    };

    const handleSaveFramework = async (e) => {
        e.preventDefault();
        if (!frameworkName.trim()) return;

        const newFramework = {
            id: crypto.randomUUID(),
            name: frameworkName.trim(),
            pipelineState: pipelineState
        };

        const updatedFrameworks = [...frameworks, newFramework];
        setFrameworks(updatedFrameworks);

        try {
            await fetch('/api/storage/research_frameworks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ value: updatedFrameworks })
            });
            setShowFrameworkModal(false);
            setFrameworkName('');
            onUpdateProjectMeta(project.id, { frameworkName: newFramework.name });
            alert('Framework saved successfully!');
        } catch (err) {
            console.error(err);
            alert('Failed to save framework.');
        }
    };

    const handleLoadFramework = (fw) => {
        if (confirm(`Override current pipeline with framework "${fw.name}"?`)) {
            savePipeline(fw.pipelineState);
            onUpdateProjectMeta(project.id, { frameworkName: fw.name });
            setShowFrameworkModal(false);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'completed': return <span style={{ background: 'hsl(160, 84%, 39%)', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold' }}>✓ DONE</span>;
            case 'in-progress': return <span style={{ background: '#f59e0b', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold' }}>⚡ IN PROGRESS</span>;
            default: return <span style={{ background: 'transparent', color: 'hsl(var(--color-text-secondary))', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold', border: '1px solid hsl(var(--color-border))' }}>PENDING</span>;
        }
    };

    return (
        <div style={{ paddingBottom: '2rem' }}>
            {showFrameworkModal && (
                <div className="modal-backdrop" onClick={() => setShowFrameworkModal(false)}>
                    <div className="card" onClick={e => e.stopPropagation()} style={{ width: '400px', maxWidth: '90%' }}>
                        <h3 style={{ marginTop: 0 }}>Pipeline Frameworks</h3>
                        <p style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>Save your current task structure as a reusable template, or load an existing one.</p>

                        <form onSubmit={handleSaveFramework} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                            <input className="input" placeholder="My Awesome Workflow" value={frameworkName} onChange={e => setFrameworkName(e.target.value)} />
                            <button type="submit" className="btn btn-primary">Save Current</button>
                        </form>

                        <div style={{ borderTop: '1px solid hsl(var(--color-border))', paddingTop: '1rem' }}>
                            <h4 style={{ margin: '0 0 0.5rem 0' }}>Load Framework</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto' }}>
                                {frameworks.length === 0 && <span style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>No saved frameworks.</span>}
                                {frameworks.map(fw => (
                                    <div key={fw.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'hsl(var(--color-bg-main))', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>
                                        <span style={{ fontWeight: 600 }}>{fw.name}</span>
                                        <button className="btn btn-secondary" style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleLoadFramework(fw)}>Load</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <button className="btn" style={{ width: '100%', marginTop: '1rem' }} onClick={() => setShowFrameworkModal(false)}>Cancel</button>
                    </div>
                </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                    <h2 style={{ margin: 0, color: 'hsl(var(--color-text-primary))' }}>Research Pipeline</h2>
                    <p style={{ color: 'hsl(var(--color-text-secondary))', margin: '0.5rem 0 0 0' }}>
                        Framework: <strong style={{ color: 'hsl(var(--color-accent))' }}>{project.frameworkName || "Default Stage Blueprint"}</strong>
                    </p>
                </div>
                <button className="btn btn-secondary" onClick={() => setShowFrameworkModal(true)}>
                    🏗️ Manage Frameworks
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {PIPELINE_STAGES.map((stage) => {
                    const isOpen = openStage === stage.id;
                    const rawStageData = pipelineState[stage.id] || {};
                    const stageData = {
                        status: rawStageData.status || 'pending',
                        tasks: rawStageData.tasks || [],
                        tools: rawStageData.tools || []
                    };
                    const progressVal = stageData.tasks.length > 0
                        ? Math.round((stageData.tasks.filter(t => t.done).length / stageData.tasks.length) * 100)
                        : 0;

                    return (
                        <div key={stage.id} className="card" style={{ padding: 0, overflow: 'hidden', borderLeft: isOpen ? '4px solid hsl(var(--color-accent))' : '4px solid transparent' }}>
                            {/* Accordion Header */}
                            <div
                                onClick={() => setOpenStage(isOpen ? null : stage.id)}
                                style={{
                                    padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    cursor: 'pointer', background: isOpen ? 'hsl(var(--color-bg-main))' : 'transparent',
                                    transition: 'background 0.2s'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'hsl(var(--color-text-primary))' }}>{stage.title}</h3>
                                    {getStatusBadge(stageData.status)}
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100px' }}>
                                        <div style={{ flex: 1, height: '6px', background: 'hsl(var(--color-border))', borderRadius: '3px', overflow: 'hidden' }}>
                                            <div style={{ height: '100%', background: 'hsl(var(--color-accent))', width: `${progressVal}%`, transition: 'width 0.3s ease' }} />
                                        </div>
                                        <span style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', minWidth: '3ch' }}>{progressVal}%</span>
                                    </div>
                                    <span style={{ fontSize: '1.2rem', color: 'hsl(var(--color-text-secondary))', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s' }}>
                                        ▼
                                    </span>
                                </div>
                            </div>

                            {/* Accordion Body */}
                            {isOpen && (
                                <div style={{ padding: '1.5rem', borderTop: '1px solid hsl(var(--color-border))' }}>
                                    <p style={{ margin: '0 0 1.5rem 0', color: 'hsl(var(--color-text-secondary))' }}>{stage.description}</p>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '2rem' }}>
                                        {/* Tasks Area */}
                                        <div>
                                            <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <span>📋 Core Tasks (Drag to Reorder)</span>
                                            </h4>

                                            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleDragEnd(e, stage.id)}>
                                                <SortableContext items={stageData.tasks} strategy={verticalListSortingStrategy}>
                                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                        {stageData.tasks.map(task => (
                                                            <SortableTaskItem
                                                                key={task.id}
                                                                task={task}
                                                                stageId={stage.id}
                                                                onToggle={toggleTask}
                                                                onDelete={deleteTask}
                                                            />
                                                        ))}
                                                    </div>
                                                </SortableContext>
                                            </DndContext>

                                            <input
                                                className="input"
                                                placeholder="+ Add custom task (Press Enter)..."
                                                style={{ marginTop: '0.5rem', width: '100%', fontSize: '0.9rem' }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && e.target.value.trim()) {
                                                        addTask(stage.id, e.target.value.trim());
                                                        e.target.value = '';
                                                    }
                                                }}
                                            />
                                        </div>

                                        {/* Tools Area */}
                                        <div style={{ background: 'hsl(var(--color-bg-main))', padding: '1.25rem', borderRadius: 'var(--radius-md)', alignSelf: 'start' }}>
                                            <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'hsl(var(--color-text-secondary))' }}>
                                                🛠️ Recommended Tools
                                            </h4>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                                                {(stageData.tools || []).map(tool => (
                                                    <span key={tool} style={{
                                                        background: 'hsl(var(--color-bg-card))', color: 'hsl(var(--color-text-primary))',
                                                        padding: '4px 8px', borderRadius: '16px', fontSize: '0.8rem', border: '1px solid hsl(var(--color-border))',
                                                        display: 'flex', alignItems: 'center', gap: '4px'
                                                    }}>
                                                        {tool}
                                                        <button
                                                            onClick={() => removeTool(stage.id, tool)}
                                                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--color-text-secondary))', padding: 0 }}
                                                        >×</button>
                                                    </span>
                                                ))}
                                            </div>
                                            <input
                                                className="input"
                                                placeholder="+ Add tool (Enter)..."
                                                style={{ width: '100%', fontSize: '0.8rem', padding: '0.4rem' }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && e.target.value.trim()) {
                                                        addTool(stage.id, e.target.value.trim());
                                                        e.target.value = '';
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
