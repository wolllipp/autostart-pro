package by.autostart.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class StatusController {
    @GetMapping("/api/v1/status")
    StatusResponse status() {
        return new StatusResponse("ok");
    }

    record StatusResponse(String status) {
    }
}
