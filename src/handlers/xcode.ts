export interface ListSchemesArgs {
  projectPath: string;
}

export interface SchemeInfo {
  name: string;
  isShared: boolean;
}

export interface ListSchemesResponse {
  projectPath: string;
  projectType: 'workspace' | 'project';
  schemes: SchemeInfo[];
  totalSchemes: number;
}

export class XcodeHandlers {
  async listSchemes(args: ListSchemesArgs): Promise<ListSchemesResponse> {
    const { projectPath } = args;

    if (!projectPath) {
      throw new Error('Project path is required');
    }

    const childProcessModule = 'node:child_process';
    const utilModule = 'node:util';
    const fsModule = 'node:fs';
    const { exec } = (await import(childProcessModule)) as typeof import('node:child_process');
    const { promisify } = (await import(utilModule)) as typeof import('node:util');
    const { existsSync, statSync } = (await import(fsModule)) as typeof import('node:fs');
    const execAsync = promisify(exec);

    if (!existsSync(projectPath)) {
      throw new Error(`Project path does not exist: ${projectPath}`);
    }

    const stats = statSync(projectPath);
    if (!stats.isDirectory()) {
      throw new Error(`Project path is not a directory: ${projectPath}`);
    }

    const isWorkspace = projectPath.endsWith('.xcworkspace');
    const isProject = projectPath.endsWith('.xcodeproj');

    if (!isWorkspace && !isProject) {
      throw new Error('Project path must be either a .xcworkspace or .xcodeproj file');
    }

    try {
      const command = isWorkspace
        ? `xcodebuild -workspace "${projectPath}" -list`
        : `xcodebuild -project "${projectPath}" -list`;

      const { stdout, stderr } = await execAsync(command);

      if (stderr && stderr.trim() !== '') {
        console.error('xcodebuild stderr:', stderr);
      }

      const schemes = this.parseXcodebuildOutput(stdout);

      return {
        projectPath,
        projectType: isWorkspace ? 'workspace' : 'project',
        schemes,
        totalSchemes: schemes.length
      };
    } catch (error: any) {
      throw new Error(`Failed to list schemes: ${error.message}`);
    }
  }

  private parseXcodebuildOutput(output: string): SchemeInfo[] {
    const lines = output.split('\n');
    const schemes: SchemeInfo[] = [];
    let inSchemesSection = false;

    for (const line of lines) {
      const trimmedLine = line.trim();

      if (trimmedLine === 'Schemes:') {
        inSchemesSection = true;
        continue;
      }

      if (inSchemesSection) {
        if (
          trimmedLine === '' ||
          trimmedLine.startsWith('Build Configurations:') ||
          trimmedLine.startsWith('If no build configuration')
        ) {
          break;
        }

        if (trimmedLine && !trimmedLine.startsWith('Information about project')) {
          const isShared = !trimmedLine.startsWith('    ');
          const schemeName = trimmedLine.trim();

          if (schemeName) {
            schemes.push({
              name: schemeName,
              isShared
            });
          }
        }
      }
    }

    return schemes;
  }
}
