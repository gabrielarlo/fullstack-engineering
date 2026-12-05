#include <sys/wait.h>
#include <unistd.h>

/* fork so the launchd-tracked process keeps the job name; child runs the shell. */
int main(void) {
    pid_t pid = fork();
    if (pid < 0) return 127;
    if (pid == 0) {
        char *const args[] = {
            "/bin/sh",
            "/Users/ninecloud/.config/opencode/scripts/weekly-model-refresh.sh",
            NULL
        };
        execv(args[0], args);
        _exit(127);
    }
    int status;
    while (waitpid(pid, &status, 0) < 0) {}
    return WIFEXITED(status) ? WEXITSTATUS(status) : 1;
}
