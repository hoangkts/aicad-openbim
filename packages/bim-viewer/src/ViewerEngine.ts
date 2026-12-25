import * as THREE from 'three';
import * as OBC from '@thatopen/components';
import * as OBCF from '@thatopen/components-front';

export interface BCFCameraPoint {
    x: number;
    y: number;
    z: number;
}

export interface BCFCameraState {
    camera_view_point: BCFCameraPoint;
    camera_direction: BCFCameraPoint;
    camera_up_vector?: BCFCameraPoint;
}

export class ViewerEngine {
    private components: OBC.Components;
    private container: HTMLElement;
    public world!: OBC.World;
    public fragments!: OBC.FragmentsManager;

    // Tools
    public highlighter!: OBCF.Highlighter;
    public hoverer!: OBCF.Hoverer;
    public hider!: OBC.Hider;
    public clipper!: OBC.Clipper;
    public lengthMeasurement!: OBCF.LengthMeasurement;
    public areaMeasurement!: OBCF.AreaMeasurement;
    public angleMeasurement!: OBCF.AngleMeasurement;

    constructor(container: HTMLElement) {
        this.container = container;
        this.components = new OBC.Components();
    }

    public async initialize() {
        const worlds = this.components.get(OBC.Worlds);
        this.world = worlds.create<OBC.SimpleScene, OBC.SimpleCamera, OBCF.PostproductionRenderer>();

        this.world.scene = new OBC.SimpleScene(this.components);
        this.world.renderer = new OBCF.PostproductionRenderer(this.components, this.container);
        this.world.camera = new OBC.SimpleCamera(this.components);

        this.world.scene.setup();
        this.components.init();
        
        this.fragments = this.components.get(OBC.FragmentsManager);
        this.world.scene.three.background = null;
        this.world.camera.controls.setLookAt(10, 10, 10, 0, 0, 0);

        this.setupTools();
        this.setupPostprocessing();

        return { world: this.world, fragments: this.fragments };
    }

    private setupTools() {
        // AICAD-45: Select/Highlight/Hover
        this.highlighter = this.components.get(OBCF.Highlighter);
        this.highlighter.setup({ world: this.world });

        this.hoverer = this.components.get(OBCF.Hoverer);
        this.hoverer.world = this.world;

        // AICAD-46: Hider (Hide/Isolate/Ghost)
        this.hider = this.components.get(OBC.Hider);

        // AICAD-47: Clipper (Section Planes)
        this.clipper = this.components.get(OBC.Clipper);

        // AICAD-48: Measurement tools
        this.lengthMeasurement = this.components.get(OBCF.LengthMeasurement);
        this.areaMeasurement = this.components.get(OBCF.AreaMeasurement);
        this.angleMeasurement = this.components.get(OBCF.AngleMeasurement);
        
        this.lengthMeasurement.world = this.world;
        this.areaMeasurement.world = this.world;
        this.angleMeasurement.world = this.world;
    }

    private setupPostprocessing() {
        // AICAD-49: Postprocessing (AO, outlines) and FastNav
        const renderer = this.world.renderer as OBCF.PostproductionRenderer;
        
        const postproduction = renderer.postproduction;
        postproduction.enabled = true;
        postproduction.outlinesEnabled = true;
        // Optionally adjust AO parameters if needed
        // postproduction.customEffects.ambientOcclusion = true;
        
        // FastNav (scale down resolution & turn off postprocessing when moving)
        renderer.turnOffOnManualMode = true;
        renderer.manualModeDelay = 200;

        const controls = this.world.camera.controls;
        const initialPixelRatio = renderer.three.getPixelRatio();
        
        controls.addEventListener('controlstart', () => {
            renderer.three.setPixelRatio(initialPixelRatio * 0.5);
        });

        controls.addEventListener('controlend', () => {
            renderer.three.setPixelRatio(initialPixelRatio);
        });
    }

    /**
     * AICAD-70: Viewpoint Camera Sync
     * Apply BCF viewpoint camera state to Viewer Camera
     */
    public async applyBCFViewpoint(state: BCFCameraState, transition: boolean = true) {
        if (!this.world || !this.world.camera) return;

        const { camera_view_point, camera_direction, camera_up_vector } = state;
        
        const target = new THREE.Vector3(
            camera_view_point.x + camera_direction.x,
            camera_view_point.y + camera_direction.y,
            camera_view_point.z + camera_direction.z
        );

        if (camera_up_vector) {
            this.world.camera.three.up.set(
                camera_up_vector.x,
                camera_up_vector.y,
                camera_up_vector.z
            );
        }

        await this.world.camera.controls.setLookAt(
            camera_view_point.x,
            camera_view_point.y,
            camera_view_point.z,
            target.x,
            target.y,
            target.z,
            transition
        );
    }

    public dispose() {
        this.components.dispose();
    }
}
