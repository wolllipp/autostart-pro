package by.autostart.api.controller;

import by.autostart.api.dto.payment.DashboardResponse;
import by.autostart.api.service.DashboardService;

import java.time.LocalDate;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class DashboardController {
    private final DashboardService dashboard;

    DashboardController(DashboardService dashboard) {
        this.dashboard = dashboard;
    }

    @GetMapping("/api/v1/manager/dashboard")
    DashboardResponse dashboard(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return dashboard.dashboard(from, to);
    }
}
